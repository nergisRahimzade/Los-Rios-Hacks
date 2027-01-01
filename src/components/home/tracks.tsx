import { tracks } from "../../../content/tracks";
import { FalconTracks } from "./falcon-tracks";

/** The falcon has six feathers to lose, so it can show six tracks. */
export function Tracks() {
  return <FalconTracks tracks={tracks.slice(0, 6)} />;
}
