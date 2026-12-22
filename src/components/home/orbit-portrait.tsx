import Image from "next/image";
import { site } from "@/lib/site";

export function OrbitPortrait() {
  return (
    <aside className="portrait" aria-label="作者头像">
      <div className="portrait-glow" aria-hidden="true" />
      <div className="orbit orbit-a" aria-hidden="true" />
      <div className="orbit orbit-b" aria-hidden="true" />
      <div className="portrait-tag tl" aria-hidden="true">38°28′N 106°16′E</div>
      <div className="portrait-tag br" aria-hidden="true">BUILDING <b>·</b> WRITING</div>
      <div className="portrait-img"><Image src="/avatar.jpg" alt="Edison 的照片" width={224} height={190} priority /></div>
      <div className="portrait-badge"><i aria-hidden="true" />{site.name}</div>
    </aside>
  );
}
