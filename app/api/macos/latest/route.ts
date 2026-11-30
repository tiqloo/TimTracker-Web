import { macosLatestResponse } from "@/lib/http/macos-latest";

// GitHub #83: public "latest version" endpoint for the Mac app's update
// hint (tiqloo/TimTracker#27). Only GET is exported, so Next.js answers
// every other method with 405.
export function GET() {
  return macosLatestResponse();
}
