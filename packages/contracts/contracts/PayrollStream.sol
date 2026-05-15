// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import { IERC20 } from "./interfaces/IERC20.sol";

contract PayrollStream {
    struct Stream {
        uint256 id;
        address employer;
        address worker;
        uint256 totalDeposit;
        uint256 startTime;
        uint256 endTime;
        uint256 amountPerSecond;
        uint256 withdrawn;
        bool active;
    }

    uint256 public nextStreamId;
    mapping(uint256 => Stream) public streams;
    mapping(address => uint256[]) private employerStreams;
    mapping(address => uint256[]) private workerStreams;

    address public immutable usdc;

    event StreamCreated(
        uint256 indexed id,
        address indexed employer,
        address indexed worker,
        uint256 totalDeposit,
        uint256 duration,
        uint256 amountPerSecond
    );
    event Withdrawn(uint256 indexed id, address indexed worker, uint256 amount);
    event StreamCancelled(uint256 indexed id, uint256 refundAmount);

    error OnlyEmployer();
    error OnlyWorker();
    error StreamNotActive();
    error InsufficientDeposit();
    error NothingToWithdraw();
    error ZeroAddress();

    constructor(address _usdc) {
        if (_usdc == address(0)) revert ZeroAddress();
        usdc = _usdc;
    }

    function createStream(
        address _worker,
        uint256 _totalDeposit,
        uint256 _duration
    ) external returns (uint256) {
        if (_worker == address(0)) revert ZeroAddress();
        if (_totalDeposit == 0) revert InsufficientDeposit();
        if (_duration == 0) revert InsufficientDeposit();

        uint256 amountPerSecond = _totalDeposit / _duration;
        if (amountPerSecond == 0) revert InsufficientDeposit();

        IERC20(usdc).transferFrom(msg.sender, address(this), _totalDeposit);

        uint256 id = nextStreamId;
        streams[id] = Stream({
            id: id,
            employer: msg.sender,
            worker: _worker,
            totalDeposit: _totalDeposit,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            amountPerSecond: amountPerSecond,
            withdrawn: 0,
            active: true
        });
        nextStreamId++;

        employerStreams[msg.sender].push(id);
        workerStreams[_worker].push(id);

        emit StreamCreated(id, msg.sender, _worker, _totalDeposit, _duration, amountPerSecond);
        return id;
    }

    function getAvailable(uint256 _streamId) public view returns (uint256) {
        Stream storage s = streams[_streamId];
        if (!s.active) return 0;

        uint256 elapsed = block.timestamp - s.startTime;
        uint256 vested = elapsed * s.amountPerSecond;
        if (vested > s.totalDeposit) vested = s.totalDeposit;

        uint256 available = vested - s.withdrawn;
        return available;
    }

    function withdraw(uint256 _streamId, uint256 _amount) external {
        Stream storage s = streams[_streamId];
        if (msg.sender != s.worker) revert OnlyWorker();
        if (!s.active) revert StreamNotActive();
        if (_amount == 0) revert NothingToWithdraw();

        uint256 available = getAvailable(_streamId);
        if (_amount > available) revert NothingToWithdraw();

        s.withdrawn += _amount;
        IERC20(usdc).transfer(s.worker, _amount);

        emit Withdrawn(_streamId, s.worker, _amount);
    }

    function cancelStream(uint256 _streamId) external {
        Stream storage s = streams[_streamId];
        if (msg.sender != s.employer) revert OnlyEmployer();
        if (!s.active) revert StreamNotActive();

        s.active = false;

        uint256 remaining = s.totalDeposit - s.withdrawn;

        if (remaining > 0) {
            IERC20(usdc).transfer(s.employer, remaining);
        }

        emit StreamCancelled(_streamId, remaining);
    }

    function getStreamsForEmployer(address _employer) external view returns (uint256[] memory) {
        return employerStreams[_employer];
    }

    function getStreamsForWorker(address _worker) external view returns (uint256[] memory) {
        return workerStreams[_worker];
    }

    function getStreamStatus(uint256 _streamId) external view returns (
        uint256 totalVested,
        uint256 available,
        uint256 withdrawn,
        bool isActive,
        uint256 remaining
    ) {
        Stream storage s = streams[_streamId];
        uint256 elapsed = block.timestamp - s.startTime;
        totalVested = elapsed * s.amountPerSecond;
        if (totalVested > s.totalDeposit) totalVested = s.totalDeposit;
        available = totalVested - s.withdrawn;
        withdrawn = s.withdrawn;
        isActive = s.active;
        remaining = s.totalDeposit - s.withdrawn;
    }
}
