import Submission from "../models/Submission.js";
import ApiError from "../utils/ApiError.js";
import { getRoomByCode } from "./room.service.js";
import { runSubmission } from "./judge0.service.js";

function getActiveProblem(room) {
  if (!room.problems?.length) return null;
  return room.problems[room.activeProblemIndex] || room.problems[0] || null;
}

function normalizeText(value) {
  return String(value || "").replace(/\r\n/g, "\n").trim();
}

export async function runCode({ roomCode, language, sourceCode, stdin }) {
  const room = await getRoomByCode(roomCode);
  if (!room.isActive) throw new ApiError(400, "Room is closed");

  return runSubmission({ language, sourceCode, stdin });
}

export async function submitCode({ roomCode, language, sourceCode, userId }) {
  const room = await getRoomByCode(roomCode);
  if (!room.isActive) throw new ApiError(400, "Room is closed");
  if (room.mode !== "challenge") {
    throw new ApiError(400, "Submit against hidden test cases is only available in challenge mode");
  }

  const activeProblem = getActiveProblem(room);
  if (!activeProblem) throw new ApiError(400, "No active problem attached to this room");

  const results = [];
  let passedCount = 0;

  for (const testCase of activeProblem.testCases) {
    const response = await runSubmission({
      language,
      sourceCode,
      stdin: testCase.input
    });

    const actualOutput = normalizeText(
      response.stdout || response.stderr || response.compile_output || response.message || ""
    );
    const expectedOutput = normalizeText(testCase.expectedOutput);
    const passed = actualOutput === expectedOutput;

    if (passed) passedCount += 1;

    results.push({
      name: testCase.name,
      passed,
      actualOutput,
      expectedOutput,
      status: response.status?.description || "Unknown",
      hidden: Boolean(testCase.isHidden)
    });
  }

  const verdict = passedCount === results.length ? "Accepted" : "Wrong Answer";

  const submission = await Submission.create({
    user: userId,
    room: room._id,
    problem: activeProblem._id,
    language,
    sourceCode,
    verdict,
    passedCount,
    totalCount: results.length,
    details: results
  });

  const visibleResults = results.map((item) => ({
    name: item.name,
    passed: item.passed,
    hidden: item.hidden,
    status: item.status
  }));

  const hiddenSummary = results.filter((item) => item.hidden);
  const hiddenPassed = hiddenSummary.filter((item) => item.passed).length;

  return {
    submissionId: submission._id,
    summary: `${verdict} · Passed ${passedCount}/${results.length} test cases`,
    testCases: visibleResults,
    hiddenSummary: {
      hiddenPassed,
      hiddenTotal: hiddenSummary.length
    },
    problemTitle: activeProblem.title
  };
}
