interface LogoProps {
  variant?: "wordmark" | "mark" | "badge";
  size?: "sm" | "md" | "lg";
}

export function ApexPulseLogo({ variant = "wordmark", size = "md" }: LogoProps) {
  const iconDims =
    size === "sm" ? { w: 26, h: 18 } : size === "lg" ? { w: 46, h: 32 } : { w: 34, h: 24 };

  if (variant === "badge") {
    const box = size === "sm" ? "w-8 h-8 rounded-lg" : size === "lg" ? "w-14 h-14 rounded-2xl" : "w-10 h-10 rounded-xl";
    return (
      <div className={`${box} bg-[#0B0D11] flex items-center justify-center shrink-0 shadow-sm`}>
        <svg width={iconDims.w * 0.85} height={iconDims.h * 0.85} viewBox="0 0 144 100" fill="none">
          <polygon points="14,84 42,20 60,20 74,56 62,74 49,40 31,84" fill="#FFFFFF" />
          <polygon points="65,84 106,16 130,16 86,84" fill="#6495ED" />
        </svg>
      </div>
    );
  }

  if (variant === "mark") {
    return (
      <svg width={iconDims.w} height={iconDims.h} viewBox="0 0 144 100" fill="none" aria-label="MYK Trading">
        <polygon points="14,84 42,20 60,20 74,56 62,74 49,40 31,84" fill="#0B0D11" />
        <polygon points="65,84 106,16 130,16 86,84" fill="#6495ED" />
      </svg>
    );
  }

  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg width={iconDims.w} height={iconDims.h} viewBox="0 0 144 100" fill="none" aria-hidden="true">
        <polygon points="14,84 42,20 60,20 74,56 62,74 49,40 31,84" fill="#0B0D11" />
        <polygon points="65,84 106,16 130,16 86,84" fill="#6495ED" />
      </svg>
      <span className={`${textSize} font-extrabold tracking-tight text-[#0B0D11]`}>
        MYK <span className="font-semibold text-[#4A7CE0]">TRADING</span>
      </span>
    </div>
  );
}
