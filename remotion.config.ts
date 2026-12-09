import { Config } from "@remotion/cli/config";

// Verified render settings from the original promo (see docs/TECHNICAL_IMPLEMENTATION.md).
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle"); // required by this engine: the original build always rendered with ANGLE (other GL backends were not evaluated)
Config.setDelayRenderTimeoutInMilliseconds(120000);
Config.setCodec("h264");
Config.setCrf(15);
Config.setPixelFormat("yuv420p");
