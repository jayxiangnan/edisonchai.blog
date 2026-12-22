export function AudioPlayer({ src, title }: { src: string; title: string }) {
  return (
    <div className="audio-player">
      <span className="audio-art" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
      </span>
      <div className="audio-body">
        <span className="audio-title">{title}</span>
        <audio controls preload="metadata" src={src}>您的浏览器不支持音频播放。</audio>
      </div>
    </div>
  );
}
