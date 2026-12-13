"use client";

import React, { useEffect, useState } from "react";

const slides = [
  {
    title: "Wireless Headphones",
    description: "Enjoy high-quality sound.",
  },
  {
    title: "Smart Watch",
    description: "Stay connected throughout the day.",
  },
  {
    title: "Portable Speaker",
    description: "Take your music anywhere.",
  },
];

const announcementStyle = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

export default function Page() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [announcement, setAnnouncement] = useState("Slide 1 of 3");

  useEffect(() => {
    if (!isPlaying) return;

    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 3000);

    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const goToSlide = (index) => {
    const nextIndex = (index + slides.length) % slides.length;

    setActiveIndex(nextIndex);
    setAnnouncement(`Slide ${nextIndex + 1} of ${slides.length}`);
  };

  const previousSlide = () => {
    goToSlide(activeIndex - 1);
  };

  const nextSlide = () => {
    goToSlide(activeIndex + 1);
  };

  const currentSlide = slides[activeIndex];

  return (
    <main>
      <section
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured products"
      >
        <div
          role="group"
          aria-roledescription="slide"
          aria-label={`Slide ${activeIndex + 1} of ${slides.length}`}
        >
          <h2>{currentSlide.title}</h2>
          <p>{currentSlide.description}</p>
        </div>

        <div>
          <button type="button" onClick={previousSlide}>
            Previous slide
          </button>

          <button type="button" onClick={nextSlide}>
            Next slide
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((playing) => !playing)}
          >
            {isPlaying
              ? "Pause automatic slide rotation"
              : "Resume automatic slide rotation"}
          </button>
        </div>

        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          style={announcementStyle}
        >
          {announcement}
        </p>
      </section>
    </main>
  );
}
