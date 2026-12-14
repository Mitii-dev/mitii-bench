"use client";

import { useEffect, useState } from "react";

export default function Page() {
  const [dimensions, setDimensions] = useState({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    function updateDimensions() {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    }

    updateDimensions();

    window.addEventListener("resize", updateDimensions);

    return () => {
      window.removeEventListener("resize", updateDimensions);
    };
  }, []);

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Viewport Size Tracker</h1>

      <p>Width: {dimensions.width}px</p>
      <p>Height: {dimensions.height}px</p>
    </main>
  );
}
