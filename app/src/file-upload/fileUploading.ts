import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE_BYTES } from "./validation";

type AllowedFileTypes = (typeof ALLOWED_FILE_TYPES)[number];
export type FileWithValidType = File & { type: AllowedFileTypes };

export async function uploadFileWithProgress({
  file,
  s3UploadUrl,
  s3UploadFields,
  setUploadProgressPercent,
}: {
  file: FileWithValidType;
  s3UploadUrl: string;
  s3UploadFields: Record<string, string>;
  setUploadProgressPercent: (percentage: number) => void;
}) {
  const formData = getFileUploadFormData(file, s3UploadFields);

  // RAILWAY: upstream posts this with ky's `onUploadProgress`, which makes fetch send
  // the body as a ReadableStream. Chrome only allows a streaming request body over
  // HTTP/2+, so it re-offers ALPN as h2-only — and against an HTTP/1.1-only S3 endpoint
  // (Railway's object storage is one) the upload dies at TLS with
  // ERR_ALPN_NEGOTIATION_FAILED, surfacing as a bare "network error". XMLHttpRequest
  // reports upload progress without a streaming body, so it works on either protocol.
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", s3UploadUrl, true);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        setUploadProgressPercent(Math.round((event.loaded / event.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setUploadProgressPercent(100);
        resolve();
      } else {
        reject(new Error(`File upload failed with status ${xhr.status}.`));
      }
    });
    xhr.addEventListener("error", () =>
      reject(new Error("File upload failed due to a network error.")),
    );
    xhr.addEventListener("abort", () =>
      reject(new Error("File upload was aborted.")),
    );

    xhr.send(formData);
  });
}

function getFileUploadFormData(
  file: File,
  s3UploadFields: Record<string, string>,
) {
  const formData = new FormData();
  Object.entries(s3UploadFields).forEach(([key, value]) => {
    formData.append(key, value);
  });
  formData.append("file", file);
  return formData;
}

export function validateFile(file: File): FileWithValidType {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File size exceeds ${MAX_FILE_SIZE_BYTES / 1024 / 1024}MB limit.`,
    );
  }

  if (!isFileWithAllowedFileType(file)) {
    throw new Error(`File type '${file.type}' is not supported.`);
  }

  return file;
}

function isFileWithAllowedFileType(file: File): file is FileWithValidType {
  return ALLOWED_FILE_TYPES.includes(file.type as AllowedFileTypes);
}
