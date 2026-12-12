import type { Design } from "./invitation";
import { validDrawingPath } from "./composition";

export function paperOutline(design: Design): string | null {
  if (design.paperShape === "custom" && design.paperPath && validDrawingPath(design.paperPath))
    return design.paperPath;
  if (design.paperShape === "arch")
    return "M12 948 L12 270 C12 -70 528 -70 528 270 L528 948 Z";
  if (design.paperShape === "rounded")
    return "M44 12 L496 12 Q528 12 528 44 L528 916 Q528 948 496 948 L44 948 Q12 948 12 916 L12 44 Q12 12 44 12 Z";
  if (design.paperShape !== "scalloped") return null;
  const commands = ["M24 24"];
  for (let x = 24; x < 516; x += 24) commands.push(`Q${x + 12} 4 ${Math.min(x + 24, 516)} 24`);
  for (let y = 24; y < 936; y += 24) commands.push(`Q536 ${y + 12} 516 ${y + 24}`);
  for (let x = 516; x > 24; x -= 24) commands.push(`Q${x - 12} 956 ${Math.max(x - 24, 24)} 936`);
  for (let y = 936; y > 24; y -= 24) commands.push(`Q4 ${y - 12} 24 ${y - 24}`);
  return commands.join(" ") + " Z";
}
