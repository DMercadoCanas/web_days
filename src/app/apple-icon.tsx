import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#9A7BCB",
        }}
      >
        <svg width="116" height="116" viewBox="0 0 24 24">
          <path
            fill="#FFFFFF"
            d="M12 20.5C12 20.5 3 15 3 8.8 3 6.1 5.1 4 7.7 4c1.7 0 3.3.9 4.3 2.3C13 4.9 14.6 4 16.3 4 18.9 4 21 6.1 21 8.8 21 15 12 20.5 12 20.5z"
          />
        </svg>
      </div>
    ),
    size,
  );
}
