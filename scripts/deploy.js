const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  const wall = await (await hre.ethers.getContractFactory("MessageWall")).deploy();
  await wall.waitForDeployment();
  const address = await wall.getAddress();

  const local = hre.network.name === "localhost";
  const config = {
    address,
    chainId: local ? 31337 : 11155111,
    chainName: local ? "Hardhat local" : "Sepolia",
    rpcUrl: local ? "http://127.0.0.1:8545" : "https://ethereum-sepolia-rpc.publicnode.com",
  };
  fs.writeFileSync(
    path.join(__dirname, "..", "web", "config.js"),
    `window.CONFIG = ${JSON.stringify(config, null, 2)};\n`
  );
  console.log(`Contrat déployé sur ${config.chainName} : ${address}`);
  console.log("web/config.js mis à jour.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
