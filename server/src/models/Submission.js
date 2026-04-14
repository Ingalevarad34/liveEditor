import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    problem: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true },
    language: { type: String, required: true },
    sourceCode: { type: String, required: true },
    verdict: { type: String, required: true },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    details: { type: [Object], default: [] }
  },
  { timestamps: true }
);

export default mongoose.model("Submission", submissionSchema);
