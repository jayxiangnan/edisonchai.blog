export function VideoPlayer({ src, poster, note }: { src: string; poster?: string; note?: string }) {
  const isHls = /\.m3u8($|\?)/.test(src);
  return (
    <div className="video-player">
      {isHls ? (
        <div className="video-note">该视频使用 HLS 流媒体格式，需支持 HLS 的播放器。原始地址：<code>{src}</code></div>
      ) : (
        <video controls preload="metadata" src={src} poster={poster}>您的浏览器不支持视频播放。</video>
      )}
      {note && <div className="video-note">{note}</div>}
    </div>
  );
}
