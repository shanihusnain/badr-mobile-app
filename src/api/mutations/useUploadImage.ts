import { api } from "../index";
import { useMutation } from "@tanstack/react-query";

/** `POST /api/upload` result — `key` is `uploads/…`, usable as a team banner/logo key. */
export type UploadImageResult = {
  key: string;
  url: string;
};

type UploadImageResponse = {
  data?: Partial<UploadImageResult>;
} & Partial<UploadImageResult>;

export const isLocalImageUri = (uri: string) =>
  uri.startsWith("file:") || uri.startsWith("content:");

const getFileMeta = (imageUri: string) => {
  const withoutQuery = imageUri.split("?")[0] ?? imageUri;
  const rawName = withoutQuery.split("/").pop() || "image.jpg";
  const filename = rawName.includes(".") ? rawName : `${rawName}.jpg`;
  const extension = filename.split(".").pop()?.toLowerCase() || "jpg";
  const type =
    extension === "jpg" || extension === "jpeg"
      ? "image/jpeg"
      : `image/${extension}`;

  return { filename, type };
};

export const uploadImage = async (
  imageUri: string,
): Promise<UploadImageResult> => {
  if (!isLocalImageUri(imageUri)) {
    throw new Error("Image upload requires a local image file");
  }

  const formData = new FormData();
  const { filename, type } = getFileMeta(imageUri);
  formData.append("file", {
    uri: imageUri,
    name: filename,
    type,
  } as unknown as Blob);

  const response = await api.post<UploadImageResponse>("api/upload", formData, {
    headers: {
      // Override instance default application/json; RN will add boundary.
      "Content-Type": "multipart/form-data",
    },
    transformRequest: (body) => body,
  });

  const body = response.data;
  const key = body?.data?.key ?? body?.key;
  const url = body?.data?.url ?? body?.url;
  if (!key) {
    throw new Error("Image upload failed. Please try again.");
  }
  return { key, url: url ?? "" };
};

export const useUploadImage = () =>
  useMutation({
    mutationFn: uploadImage,
    mutationKey: ["uploadImage"],
  });
