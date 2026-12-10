// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {CipherPokerDealPOC} from "./CipherPokerDealPOC.sol";

contract CipherPokerTableFactory {
    uint64 public constant OPEN_TABLE_TTL = 1 days;
    uint8 public constant factoryVersion = 5;

    enum TableState {
        Open,
        Ready,
        Cancelled,
        Expired
    }

    struct Table {
        address creator;
        address invitedPlayer;
        address opponent;
        address gameAddress;
        uint64 createdAt;
        TableState state;
    }

    uint256 public nextTableId = 1;
    mapping(uint256 tableId => Table table) private _tables;

    event TableCreated(uint256 indexed tableId, address indexed creator, address indexed invitedPlayer);
    event TableJoined(uint256 indexed tableId, address indexed opponent, address gameAddress);
    event TableCancelled(uint256 indexed tableId);
    event TableExpired(uint256 indexed tableId);

    function createTable(address invitedPlayer) external returns (uint256 tableId) {
        require(invitedPlayer != msg.sender, "creator cannot invite self");
        tableId = nextTableId++;
        _tables[tableId] = Table({
            creator: msg.sender,
            invitedPlayer: invitedPlayer,
            opponent: address(0),
            gameAddress: address(0),
            createdAt: uint64(block.timestamp),
            state: TableState.Open
        });

        emit TableCreated(tableId, msg.sender, invitedPlayer);
    }

    function joinTable(uint256 tableId) external returns (address gameAddress) {
        Table storage table = _tables[tableId];
        require(table.state == TableState.Open, "table is not open");
        require(msg.sender != table.creator, "creator cannot join");
        require(table.invitedPlayer == address(0) || msg.sender == table.invitedPlayer, "not invited player");

        table.opponent = msg.sender;
        gameAddress = address(new CipherPokerDealPOC(table.creator, msg.sender));
        table.gameAddress = gameAddress;
        table.state = TableState.Ready;

        emit TableJoined(tableId, msg.sender, gameAddress);
    }

    function cancelTable(uint256 tableId) external {
        Table storage table = _tables[tableId];
        require(table.state == TableState.Open, "table is not open");
        require(msg.sender == table.creator, "not table creator");

        table.state = TableState.Cancelled;
        emit TableCancelled(tableId);
    }

    function expireTable(uint256 tableId) external {
        Table storage table = _tables[tableId];
        require(table.state == TableState.Open, "table is not open");
        require(block.timestamp >= table.createdAt + OPEN_TABLE_TTL, "table has not expired");

        table.state = TableState.Expired;
        emit TableExpired(tableId);
    }

    function getTable(uint256 tableId) external view returns (Table memory) {
        require(_tables[tableId].creator != address(0), "table does not exist");
        return _tables[tableId];
    }
}