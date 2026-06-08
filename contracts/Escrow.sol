// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Escrow {
    enum State { AWAITING, DISPUTED, COMPLETE, REFUNDED }

    address public immutable buyer;
    address public immutable seller;
    address public immutable arbiter;
    uint256 public immutable amount;
    uint256 public immutable deadline;
    State   public state;
    uint256 public createdAt;

    event FundsDeposited(address indexed buyer, uint256 amount);
    event DeliveryConfirmed(address indexed buyer);
    event DisputeOpened(address indexed buyer);
    event DisputeResolved(bool releasedToSeller);
    event Refunded(address indexed to);
    event DeadlineClaimed(address indexed seller, uint256 amount);

    modifier onlyBuyer()   { require(msg.sender == buyer,   "Not buyer");   _; }
    modifier onlyArbiter() { require(msg.sender == arbiter, "Not arbiter"); _; }
    modifier inState(State expected) { require(state == expected, "Wrong state"); _; }

    constructor(address _seller, address _arbiter, uint256 _durationDays) payable {
        require(msg.value > 0,          "Must deposit ETH");
        require(_seller  != address(0), "Invalid seller");
        require(_arbiter != address(0), "Invalid arbiter");
        require(_seller  != msg.sender, "Buyer cannot be seller");
        require(_arbiter != msg.sender, "Buyer cannot be arbiter");
        require(_seller  != _arbiter,   "Seller cannot be arbiter");
        require(_durationDays >= 1 && _durationDays <= 365, "Duration must be 1-365 days");

        buyer     = msg.sender;
        seller    = _seller;
        arbiter   = _arbiter;
        amount    = msg.value;
        createdAt = block.timestamp;
        deadline  = block.timestamp + _durationDays * 1 days;
        state     = State.AWAITING;

        emit FundsDeposited(msg.sender, msg.value);
    }

    /// @notice Buyer confirms goods/service received — pays seller
    function confirmDelivery() external onlyBuyer inState(State.AWAITING) {
        state = State.COMPLETE;
        emit DeliveryConfirmed(msg.sender);
        (bool ok,) = payable(seller).call{value: amount}("");
        require(ok, "Transfer failed");
    }

    /// @notice Buyer opens a dispute — freezes funds until arbiter decides
    function dispute() external onlyBuyer inState(State.AWAITING) {
        state = State.DISPUTED;
        emit DisputeOpened(msg.sender);
    }

    /// @notice Arbiter resolves a dispute
    function resolveDispute(bool releaseToSeller) external onlyArbiter inState(State.DISPUTED) {
        emit DisputeResolved(releaseToSeller);
        if (releaseToSeller) {
            state = State.COMPLETE;
            (bool ok,) = payable(seller).call{value: amount}("");
            require(ok, "Transfer failed");
        } else {
            state = State.REFUNDED;
            (bool ok,) = payable(buyer).call{value: amount}("");
            require(ok, "Transfer failed");
        }
    }

    /// @notice Arbiter can refund buyer at any time (seller no-show, fraud, etc.)
    function arbiterRefund() external onlyArbiter {
        require(state == State.AWAITING || state == State.DISPUTED, "Cannot refund");
        state = State.REFUNDED;
        emit Refunded(buyer);
        (bool ok,) = payable(buyer).call{value: amount}("");
        require(ok, "Transfer failed");
    }

    /// @notice Seller can claim funds if buyer hasn't acted by the deadline
    function claimAfterDeadline() external inState(State.AWAITING) {
        require(msg.sender == seller, "Not seller");
        require(block.timestamp > deadline, "Deadline not reached");
        state = State.COMPLETE;
        emit DeadlineClaimed(seller, amount);
        (bool ok,) = payable(seller).call{value: amount}("");
        require(ok, "Transfer failed");
    }
}
