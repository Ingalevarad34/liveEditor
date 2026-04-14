import Submission from "../models/Submission.js";
import Room from "../models/Room.js";
import ApiError from "../utils/ApiError.js";

async function findRoom(roomCode) {
  const room = await Room.findOne({ roomCode }).populate("problems", "title");
  if (!room) throw new ApiError(404, "Room not found");
  return room;
}

export async function getSubmissionHistory(roomCode) {
  const room = await findRoom(roomCode);

  const submissions = await Submission.find({ room: room._id })
    .populate("user", "name email")
    .populate("problem", "title")
    .sort({ createdAt: -1 })
    .limit(100);

  return submissions.map((submission) => {
    const hiddenDetails = (submission.details || []).filter((detail) => detail.hidden);
    const hiddenPassed = hiddenDetails.filter((detail) => detail.passed).length;

    return {
      _id: submission._id,
      user: {
        _id: submission.user?._id,
        name: submission.user?.name || "Unknown"
      },
      problem: {
        _id: submission.problem?._id,
        title: submission.problem?.title || "Unknown Problem"
      },
      language: submission.language,
      verdict: submission.verdict,
      passedCount: submission.passedCount,
      totalCount: submission.totalCount,
      hiddenPassed,
      hiddenTotal: hiddenDetails.length,
      createdAt: submission.createdAt
    };
  });
}

export async function getRoomLeaderboard(roomCode) {
  const room = await findRoom(roomCode);

  const submissions = await Submission.find({ room: room._id })
    .populate("user", "name")
    .populate("problem", "title")
    .sort({ createdAt: 1 });

  const board = new Map();

  for (const submission of submissions) {
    const userId = submission.user?._id?.toString() || "unknown";
    if (!board.has(userId)) {
      board.set(userId, {
        userId,
        name: submission.user?.name || "Unknown",
        submissions: 0,
        accepted: 0,
        passedCount: 0,
        totalCount: 0,
        bestByProblem: {}
      });
    }

    const entry = board.get(userId);
    entry.submissions += 1;
    if (submission.verdict === "Accepted") entry.accepted += 1;
    entry.passedCount += submission.passedCount || 0;
    entry.totalCount += submission.totalCount || 0;

    const problemId = submission.problem?._id?.toString() || "unknown-problem";
    const previous = entry.bestByProblem[problemId];
    if (!previous || (submission.passedCount || 0) > previous.passedCount) {
      entry.bestByProblem[problemId] = {
        title: submission.problem?.title || "Unknown Problem",
        passedCount: submission.passedCount || 0,
        totalCount: submission.totalCount || 0
      };
    }
  }

  return [...board.values()]
    .map((entry) => {
      const bestScores = Object.values(entry.bestByProblem);
      const score = bestScores.reduce((sum, item) => {
        if (!item.totalCount) return sum;
        return sum + Math.round((item.passedCount / item.totalCount) * 100);
      }, 0);

      return {
        userId: entry.userId,
        name: entry.name,
        score,
        submissions: entry.submissions,
        accepted: entry.accepted,
        accuracy: entry.totalCount ? Math.round((entry.passedCount / entry.totalCount) * 100) : 0
      };
    })
    .sort((a, b) => b.score - a.score || b.accepted - a.accepted || a.submissions - b.submissions);
}

export async function getHiddenAnalytics(roomCode) {
  const room = await findRoom(roomCode);

  const submissions = await Submission.find({ room: room._id })
    .populate("user", "name")
    .populate("problem", "title")
    .sort({ createdAt: -1 })
    .limit(150);

  const analyticsMap = new Map();

  for (const submission of submissions) {
    const problemId = submission.problem?._id?.toString() || "unknown-problem";
    if (!analyticsMap.has(problemId)) {
      analyticsMap.set(problemId, {
        problemId,
        title: submission.problem?.title || "Unknown Problem",
        hiddenPassed: 0,
        hiddenTotal: 0,
        runs: 0,
        trend: []
      });
    }

    const entry = analyticsMap.get(problemId);
    const hiddenDetails = (submission.details || []).filter((detail) => detail.hidden);
    const hiddenPassed = hiddenDetails.filter((detail) => detail.passed).length;

    entry.hiddenPassed += hiddenPassed;
    entry.hiddenTotal += hiddenDetails.length;
    entry.runs += 1;
    entry.trend.push({
      user: submission.user?.name || "Unknown",
      verdict: submission.verdict,
      hiddenPassed,
      hiddenTotal: hiddenDetails.length,
      createdAt: submission.createdAt
    });
  }

  return [...analyticsMap.values()].map((entry) => ({
    ...entry,
    hiddenPassRate: entry.hiddenTotal ? Math.round((entry.hiddenPassed / entry.hiddenTotal) * 100) : 0,
    trend: entry.trend.slice(0, 8)
  }));
}
