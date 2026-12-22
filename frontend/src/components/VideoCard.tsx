import { fmtDate } from '../lib/format'
import type { Video } from '../lib/types'

export default function VideoCard({ video }: { video: Video }) {
  return (
    <article className="card video-card" style={{ overflow: 'hidden' }}>
      <div className="video-frame">
        {video.youtube_id ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.youtube_id}`}
            title={video.title}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : video.file_url ? (
          <video src={video.file_url} controls preload="metadata" />
        ) : null}
      </div>
      <div className="card-body">
        <h3 style={{ marginBottom: 4 }}>{video.title}</h3>
        <div className="muted small">{fmtDate(video.published_at)}</div>
        {video.description && <p className="small" style={{ marginTop: 8, marginBottom: 0 }}>{video.description}</p>}
      </div>
    </article>
  )
}
