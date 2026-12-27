// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Mur de messages
/// @notice Chacun peut publier un message contre un paiement minimum.
///         Les messages sont publics et ne peuvent être ni modifiés ni effacés.
contract MessageWall {
    /// @dev Un message : auteur, date, nombre de « j'aime » et texte.
    ///      Aucune donnée personnelle n'est demandée : seule l'adresse du portefeuille est enregistrée.
    struct Message {
        address author;
        uint64 timestamp;
        uint32 likes;
        string text;
    }

    /// @notice Montant minimum à payer pour publier.
    uint256 public constant MIN_PRICE = 0.001 ether;
    /// @notice Longueur maximale en octets UTF-8 ("é" = 2 octets, un emoji = 4 ou plus).
    uint256 public constant MAX_LENGTH = 280;
    /// @notice Nombre maximum de messages lus en un appel, pour limiter le coût de lecture.
    uint256 public constant MAX_PAGE_SIZE = 50;

    /// @notice Propriétaire : l'adresse qui a déployé le contrat (non modifiable).
    address public immutable owner;
    /// @dev Tableau de tous les messages ; l'index sert d'identifiant.
    Message[] private _messages;

    /// @notice hasLiked[id][adresse] vaut true si l'adresse a déjà aimé le message.
    mapping(uint256 => mapping(address => bool)) public hasLiked;

    // Événements : permettent de suivre l'activité du contrat depuis l'extérieur.
    event MessagePosted(uint256 indexed id, address indexed author, uint256 paid, string text);
    event MessageLiked(uint256 indexed id, address indexed liker, uint32 likes);
    event FundsWithdrawn(address indexed to, uint256 amount);

    // Erreurs personnalisées : moins coûteuses en gas que des messages texte.
    error NotOwner();
    error PaymentTooLow();
    error EmptyMessage();
    error MessageTooLong();
    error UnknownMessage();
    error AlreadyLiked();
    error NothingToWithdraw();
    error WithdrawFailed();

    /// @dev Contrôle d'accès : réserve une fonction au propriétaire.
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /// @dev Le déployeur devient le propriétaire.
    constructor() {
        owner = msg.sender;
    }

    /// @notice Publie un message. Tout montant au-delà du minimum est conservé par le contrat.
    function postMessage(string calldata text) external payable {
        if (msg.value < MIN_PRICE) revert PaymentTooLow();
        uint256 length = bytes(text).length;
        if (length == 0) revert EmptyMessage();
        if (length > MAX_LENGTH) revert MessageTooLong();

        uint256 id = _messages.length;
        _messages.push(Message(msg.sender, uint64(block.timestamp), 0, text));
        emit MessagePosted(id, msg.sender, msg.value, text);
    }

    /// @notice Ajoute un « j'aime » (un seul par adresse et par message, définitif).
    function like(uint256 id) external {
        if (id >= _messages.length) revert UnknownMessage();
        if (hasLiked[id][msg.sender]) revert AlreadyLiked();
        hasLiked[id][msg.sender] = true;
        uint32 likes = ++_messages[id].likes;
        emit MessageLiked(id, msg.sender, likes);
    }

    /// @notice Nombre total de messages publiés.
    function messageCount() external view returns (uint256) {
        return _messages.length;
    }

    /// @notice Lit une page de messages, du plus récent au plus ancien.
    /// @param before Renvoie les messages d'identifiant strictement inférieur à `before`.
    ///               Passer messageCount() (ou plus) pour la première page.
    /// @param limit  Nombre de messages voulus (plafonné à MAX_PAGE_SIZE).
    /// @param viewer Adresse pour laquelle indiquer les messages déjà aimés.
    /// @return page  Les messages ; le i-ème a l'identifiant `end - 1 - i`.
    /// @return liked liked[i] vaut true si `viewer` a aimé page[i].
    /// @return end   `before` ramené au nombre total de messages.
    function getMessages(uint256 before, uint256 limit, address viewer)
        external
        view
        returns (Message[] memory page, bool[] memory liked, uint256 end)
    {
        end = before < _messages.length ? before : _messages.length;
        if (limit > MAX_PAGE_SIZE) limit = MAX_PAGE_SIZE;
        if (limit > end) limit = end;

        page = new Message[](limit);
        liked = new bool[](limit);
        for (uint256 i = 0; i < limit; i++) {
            uint256 id = end - 1 - i;
            page[i] = _messages[id];
            liked[i] = hasLiked[id][viewer];
        }
    }

    /// @notice Envoie au propriétaire toutes les sommes collectées.
    function withdraw() external onlyOwner {
        uint256 amount = address(this).balance;
        if (amount == 0) revert NothingToWithdraw();
        // L'événement est émis avant le transfert ; seul le propriétaire reçoit les fonds.
        emit FundsWithdrawn(owner, amount);
        (bool ok, ) = payable(owner).call{value: amount}("");
        if (!ok) revert WithdrawFailed();
    }
}
