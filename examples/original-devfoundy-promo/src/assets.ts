import { staticFile } from "remotion";
import { ensureFonts, loadImage } from "../../../components/scene/panels";
import type { Course } from "../../../components/scene/ui";

export type ImageKey = "debateai" | "jarvis" | "kinetic" | "openbridge" | "stagewrite";
export type Assets = {
  courses: Course[];
  img: Record<ImageKey, HTMLImageElement>;
};

/** Files expected in public/img/. They are NOT committed (see public/img/README.md); a labelled placeholder is used when one is missing. */
const IMG_FILES: Record<ImageKey, string> = {
  debateai: "img/debateai.png",
  jarvis: "img/jarvis-ai.jpg",
  kinetic: "img/kineticform.png",
  openbridge: "img/openbridge.png",
  stagewrite: "img/stagewrite-ai.png",
};

/** 1440x900 stand-in so the project still renders end-to-end without the private screenshots. */
async function placeholder(file: string) {
  const cv = document.createElement("canvas");
  cv.width = 1440;
  cv.height = 900;
  const g = cv.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 1440, 900);
  grad.addColorStop(0, "#1a191e");
  grad.addColorStop(1, "#292e93");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1440, 900);
  g.fillStyle = "#fb633e";
  g.fillRect(96, 96, 28, 28);
  g.fillStyle = "#f7f2e4";
  g.font = '600 44px ui-monospace, Menlo, monospace';
  g.fillText("PROJECT SCREENSHOT", 148, 126);
  g.fillStyle = "#c0bbff";
  g.font = '500 34px ui-monospace, Menlo, monospace';
  g.fillText(`add public/${file}`, 96, 190);
  return loadImage(cv.toDataURL("image/png"));
}

async function loadShot(file: string) {
  try {
    return await loadImage(staticFile(file));
  } catch {
    return placeholder(file);
  }
}

export async function loadAssets(): Promise<Assets> {
  const keys = Object.keys(IMG_FILES) as ImageKey[];
  const [courses, ...imgs] = await Promise.all([
    fetch(staticFile("data/courses.json")).then((r) => r.json() as Promise<Course[]>),
    ...keys.map((k) => loadShot(IMG_FILES[k])),
  ]);
  if (courses.length !== 54) throw new Error(`expected 54 published courses, got ${courses.length}`);
  await ensureFonts();
  const img = Object.fromEntries(keys.map((k, i) => [k, imgs[i]])) as Assets["img"];
  return { courses, img };
}
