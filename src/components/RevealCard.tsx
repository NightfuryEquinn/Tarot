"use client";

import { CardBack } from "./CardBack";
import { BurnReveal } from "./BurnReveal";

export function RevealCard({ image, reversed, revealed, animating }: {
  image: string;
  reversed: boolean;
  revealed: boolean;
  animating: boolean;
}) {
  return (
    <span className="relative block aspect-[3/5] w-full overflow-hidden border border-line">
      <img src={image} alt="" width="480" height="800" className="size-full object-cover"
        style={{ visibility: revealed ? "visible" : "hidden", rotate: reversed ? "180deg" : undefined }} />
      {!revealed && <span className="absolute inset-0"><CardBack /></span>}
      {revealed && animating && <BurnReveal card duration={1800} />}
    </span>
  );
}
