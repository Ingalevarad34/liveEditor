import axios from "axios";
import { env } from "../config/env.js";

const fallbackLanguageMap = {
  javascript: 63,
  python: 71,
  java: 62,
  cpp: 54,
  c: 50
};

let remoteLanguageMap = null;

async function getRemoteLanguageMap() {
  if (remoteLanguageMap) return remoteLanguageMap;

  try {
    const response = await axios.get(`${env.judge0BaseUrl}/languages`);
    const languages = response.data || [];

    const map = {};
    for (const item of languages) {
      const name = item.name.toLowerCase();
      if (name.includes("javascript") && !map.javascript) map.javascript = item.id;
      if (name.includes("python") && !map.python) map.python = item.id;
      if (name.includes("java") && !name.includes("javascript") && !map.java) map.java = item.id;
      if (name.includes("c++") && !map.cpp) map.cpp = item.id;
      if (name === "c" && !map.c) map.c = item.id;
    }

    remoteLanguageMap = { ...fallbackLanguageMap, ...map };
    return remoteLanguageMap;
  } catch {
    remoteLanguageMap = fallbackLanguageMap;
    return remoteLanguageMap;
  }
}

function buildHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (env.judge0AuthToken) {
    headers["X-Auth-Token"] = env.judge0AuthToken;
  }
  return headers;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeJavaSource(sourceCode) {
  const source = String(sourceCode || "");

  // Judge0 runs Java submissions as Main, so convert the primary class name.
  if (/public\s+class\s+Main\b/.test(source) || /class\s+Main\b/.test(source)) {
    return source;
  }

  const publicClassMatch = source.match(/public\s+class\s+([A-Za-z_]\w*)/);
  const classMatch = source.match(/class\s+([A-Za-z_]\w*)/);
  const className = publicClassMatch?.[1] || classMatch?.[1];

  if (!className) return source;

  return source.replace(new RegExp(`\\b${escapeRegExp(className)}\\b`, "g"), "Main");
}

function prepareSourceCode(language, sourceCode) {
  if (language === "java") {
    return normalizeJavaSource(sourceCode);
  }

  return sourceCode;
}

export async function runSubmission({ language, sourceCode, stdin = "", expectedOutput }) {
  const languageMap = await getRemoteLanguageMap();
  const languageId = languageMap[language] || fallbackLanguageMap.javascript;

  const payload = {
    language_id: languageId,
    source_code: prepareSourceCode(language, sourceCode),
    stdin,
    cpu_time_limit: 2,
    wall_time_limit: 5,
    memory_limit: 128000
  };

  if (expectedOutput !== undefined) {
    payload.expected_output = expectedOutput;
  }

  const { data } = await axios.post(
    `${env.judge0BaseUrl}/submissions?base64_encoded=false&wait=true`,
    payload,
    { headers: buildHeaders() }
  );

  return data;
}
