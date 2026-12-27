const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MessageWall", function () {
  let wall, owner, alice, bob, price;

  beforeEach(async function () {
    [owner, alice, bob] = await ethers.getSigners();
    wall = await (await ethers.getContractFactory("MessageWall")).deploy();
    price = await wall.MIN_PRICE();
  });

  const post = (text, who = alice, value = price) =>
    wall.connect(who).postMessage(text, { value });

  it("publie un message et émet l'événement", async function () {
    await expect(post("Bonjour"))
      .to.emit(wall, "MessagePosted")
      .withArgs(0, alice.address, price, "Bonjour");
    const [page] = await wall.getMessages(1, 10, ethers.ZeroAddress);
    expect(page[0].author).to.equal(alice.address);
    expect(page[0].text).to.equal("Bonjour");
    expect(page[0].timestamp).to.be.gt(0);
  });

  it("refuse un paiement insuffisant", async function () {
    await expect(post("x", alice, price - 1n)).to.be.revertedWithCustomError(wall, "PaymentTooLow");
  });

  it("limite la longueur en octets", async function () {
    await expect(post("")).to.be.revertedWithCustomError(wall, "EmptyMessage");
    await post("a".repeat(280));
    await post("é".repeat(140));
    await expect(post("a".repeat(281))).to.be.revertedWithCustomError(wall, "MessageTooLong");
    await expect(post("é".repeat(141))).to.be.revertedWithCustomError(wall, "MessageTooLong");
  });

  it("pagine du plus récent au plus ancien", async function () {
    for (let i = 0; i < 5; i++) await post(`m${i}`);
    const texts = async (before, limit) =>
      (await wall.getMessages(before, limit, ethers.ZeroAddress))[0].map((m) => m.text);
    expect(await texts(ethers.MaxUint256, 2)).to.deep.equal(["m4", "m3"]);
    expect(await texts(3, 2)).to.deep.equal(["m2", "m1"]);
    expect(await texts(1, 2)).to.deep.equal(["m0"]);
    expect(await texts(0, 2)).to.deep.equal([]);
  });

  it("plafonne la taille d'une page", async function () {
    for (let i = 0; i < 51; i++) await post("m");
    const [page] = await wall.getMessages(51, 1000, ethers.ZeroAddress);
    expect(page.length).to.equal(50);
  });

  it("accepte un seul j'aime par adresse et par message", async function () {
    await post("m");
    await expect(wall.connect(bob).like(0)).to.emit(wall, "MessageLiked").withArgs(0, bob.address, 1);
    await expect(wall.connect(bob).like(0)).to.be.revertedWithCustomError(wall, "AlreadyLiked");
    await wall.connect(alice).like(0);
    const [page, liked] = await wall.getMessages(1, 1, bob.address);
    expect(page[0].likes).to.equal(2);
    expect(liked[0]).to.equal(true);
    await expect(wall.like(7)).to.be.revertedWithCustomError(wall, "UnknownMessage");
  });

  it("réserve le retrait au propriétaire", async function () {
    await post("m", alice, price * 3n);
    await expect(wall.connect(alice).withdraw()).to.be.revertedWithCustomError(wall, "NotOwner");
    await expect(wall.withdraw()).to.changeEtherBalances([owner, wall], [price * 3n, -price * 3n]);
    await expect(wall.withdraw()).to.be.revertedWithCustomError(wall, "NothingToWithdraw");
  });
});
