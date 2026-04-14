import mongoose from "mongoose";

const recordingSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true }
  },
  { timestamps: true }
);

export default mongoose.model("Recording", recordingSchema);
