import { promises as fs } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { NextResponse } from "next/server";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
const UPLOADED_IMAGE_FILENAME_PATTERN =
  /^\d+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|gif)$/i;

function isUploadedImagePath(imagePath: string) {
  const filename = path.basename(imagePath);
  return UPLOADED_IMAGE_FILENAME_PATTERN.test(filename);
}

export async function GET() {
  try {
    const imagesDirectory = path.join(process.cwd(), "public", "images");
    const entries = await fs.readdir(imagesDirectory, { withFileTypes: true });
    const images = entries
      .filter((entry) => entry.isFile())
      .filter((entry) => IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => `/images/${entry.name}`)
      .sort((a, b) => a.localeCompare(b));
    return NextResponse.json({
      images,
      uploadedImages: images.filter(isUploadedImagePath),
    });
  } catch {
    return NextResponse.json({ images: [], uploadedImages: [] });
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const uploads = formData.getAll("file");
    const imagesDirectory = path.join(process.cwd(), "public", "images");
    await fs.mkdir(imagesDirectory, { recursive: true });
    const saved: string[] = [];
    for (const upload of uploads) {
      if (!(upload instanceof File)) continue;
      if (!upload.type.startsWith("image/")) continue;
      const extension = path.extname(upload.name).toLowerCase() || ".png";
      if (!IMAGE_EXTENSIONS.has(extension)) continue;
      const filename = `${Date.now()}-${randomUUID()}${extension}`;
      const destination = path.join(imagesDirectory, filename);
      const bytes = Buffer.from(await upload.arrayBuffer());
      await fs.writeFile(destination, bytes);
      saved.push(`/images/${filename}`);
    }
    return NextResponse.json({ images: saved });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const imagePath = searchParams.get("path");
    if (!imagePath || !imagePath.startsWith("/images/") || !isUploadedImagePath(imagePath)) {
      return NextResponse.json({ error: "Image cannot be deleted" }, { status: 400 });
    }
    const imagesDirectory = path.join(process.cwd(), "public", "images");
    const filename = path.basename(imagePath);
    const destination = path.join(imagesDirectory, filename);
    await fs.unlink(destination);
    return NextResponse.json({ deleted: imagePath });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 400 });
  }
}
