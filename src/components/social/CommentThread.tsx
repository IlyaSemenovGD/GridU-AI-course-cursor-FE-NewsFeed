import type { Comment } from '../../types/feed'

function CommentBlock({
  comment,
  depth = 0,
}: {
  comment: Comment
  depth?: number
}) {
  return (
    <li className={depth > 0 ? 'mt-3 border-l-2 border-violet-200 pl-3 dark:border-violet-900' : ''}>
      <div className="flex gap-2.5">
        <img
          src={comment.user.avatarUrl}
          alt=""
          className="mt-0.5 size-8 shrink-0 rounded-full"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {comment.user.name}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              @{comment.user.handle} · {comment.createdAt}
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {comment.text}
          </p>
          {comment.replies && comment.replies.length > 0 && (
            <ul className="mt-2 space-y-0">
              {comment.replies.map((r) => (
                <CommentBlock key={r.id} comment={r} depth={depth + 1} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  )
}

type CommentThreadProps = {
  comments: Comment[]
}

export function CommentThread({ comments }: CommentThreadProps) {
  if (comments.length === 0) return null

  return (
    <ul className="space-y-4 border-t border-zinc-100 pt-4 dark:border-zinc-800">
      {comments.map((c) => (
        <CommentBlock key={c.id} comment={c} />
      ))}
    </ul>
  )
}
