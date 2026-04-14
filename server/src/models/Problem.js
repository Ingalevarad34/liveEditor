import mongoose from "mongoose";

const testCaseSchema = new mongoose.Schema(
  {
    name: String,
    input: String,
    expectedOutput: String,
    isHidden: { type: Boolean, default: false }
  },
  { _id: false }
);

const exampleSchema = new mongoose.Schema(
  {
    input: String,
    output: String,
    explanation: String
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    difficulty: { type: String, default: "Easy" },
    description: { type: String, required: true },
    examples: [exampleSchema],
    testCases: [testCaseSchema],
    starterCode: { type: Object, default: {} }
  },
  { timestamps: true }
);

export default mongoose.model("Problem", problemSchema);
