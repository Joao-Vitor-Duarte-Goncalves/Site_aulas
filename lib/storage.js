import { promises as fs } from "fs";
import path from "path";

// Se houver token do Vercel Blob, usamos o Blob (produção).
// Caso contrário, salvamos em disco local em /public/uploads (desenvolvimento).
const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

function slugify(name) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9.\-_]/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();
}

/**
 * Salva um arquivo e retorna a URL pública para acessá-lo.
 */
export async function saveFile(filename, buffer, contentType) {
  const safeName = `${Date.now()}-${slugify(filename)}`;

  if (useBlob) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`uploads/${safeName}`, buffer, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    });
    return blob.url;
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, safeName), buffer);
  return `/uploads/${safeName}`;
}

/**
 * Remove um arquivo a partir da sua URL pública.
 */
export async function deleteFile(url) {
  if (!url) return;

  if (useBlob) {
    const { del } = await import("@vercel/blob");
    try {
      await del(url);
    } catch {
      // arquivo já pode não existir; ignoramos
    }
    return;
  }

  try {
    const relative = url.replace(/^\//, "");
    await fs.unlink(path.join(process.cwd(), "public", relative));
  } catch {
    // ignora se não existir
  }
}

/**
 * Lê uma lista (array) de um arquivo JSON. Retorna [] se não existir.
 */
export async function readJson(filename) {
  if (useBlob) {
    const { list } = await import("@vercel/blob");
    const { blobs } = await list({ prefix: filename });
    const found = blobs.find((b) => b.pathname === filename);
    if (!found) return [];
    const res = await fetch(`${found.url}?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return [];
    return await res.json();
  }

  try {
    const data = await fs.readFile(path.join(LOCAL_DATA_DIR, filename), "utf8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/**
 * Grava uma lista (array) num arquivo JSON.
 */
export async function writeJson(filename, data) {
  const json = JSON.stringify(data, null, 2);

  if (useBlob) {
    const { put } = await import("@vercel/blob");
    await put(filename, json, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return;
  }

  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DATA_DIR, filename), json);
}
