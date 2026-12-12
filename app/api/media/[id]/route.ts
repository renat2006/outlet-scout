import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { z } from "zod";
import { deletePendingUserMedia, getMediaRecord } from "@/entities/media";
import { getCurrentSession } from "@/entities/session";
import { openReadStream, statObject } from "@/shared/storage";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();
const RANGE_RE = /^bytes=(\d*)-(\d*)$/;

function parseByteRange(
  header: string,
  totalSize: number,
): { start: number; end: number } | "invalid" {
  const match = RANGE_RE.exec(header.trim());
  if (!match) return "invalid";
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return "invalid";

  let start: number;
  let end: number;

  if (!rawStart && rawEnd) {
    const suffixLength = Number(rawEnd);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) return "invalid";
    start = Math.max(0, totalSize - suffixLength);
    end = totalSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : totalSize - 1;
  }

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    start >= totalSize
  ) {
    return "invalid";
  }

  return { start, end: Math.min(end, totalSize - 1) };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session) {
    return new NextResponse(null, { status: 401 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return new NextResponse(null, { status: 404 });
  }

  const record = await getMediaRecord(id);
  if (!record) {
    return new NextResponse(null, { status: 404 });
  }

  const isOwner = record.uploadedBy === session.user.id;
  if (!isOwner && session.user.role !== "admin") {
    return new NextResponse(null, { status: 404 });
  }

  const stat = await statObject(record.storagePath);
  if (!stat) {
    return new NextResponse(null, { status: 404 });
  }

  const baseHeaders: Record<string, string> = {
    "Content-Type": record.mimeType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": record.kind === "audio" ? "private, no-store" : "private, max-age=3600",
    "Content-Disposition": "inline",
  };

  const rangeHeader = request.headers.get("range");
  if (rangeHeader) {
    const parsedRange = parseByteRange(rangeHeader, stat.size);
    if (parsedRange === "invalid") {
      return new NextResponse(null, {
        status: 416,
        headers: {
          "Content-Range": `bytes */${stat.size}`,
        },
      });
    }

    const { start, end } = parsedRange;
    const stream = openReadStream(record.storagePath, { start, end });
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  const stream = openReadStream(record.storagePath);
  return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(stat.size),
    },
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session) {
    return new NextResponse(null, { status: 401 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return new NextResponse(null, { status: 404 });
  }

  const removed = await deletePendingUserMedia(session.user.id, id);
  return new NextResponse(null, { status: removed ? 204 : 404 });
}
