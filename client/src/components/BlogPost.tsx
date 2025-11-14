import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  FacebookIcon,
  LinkedinIcon,
  Mail,
  MessageCircle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { API_BASE_URL } from "@/config/api";

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  type: string;
  author: string;
  author_linkedin?: string;
  author_title?: string;
  author_photo?: string;
  featured_image: string;
  views: number;
  created_at: string;
  updated_at: string;
  tags?: string;
}

interface Comment {
  id: number;
  blog_post_id: number;
  name: string;
  email: string;
  comment: string;
  status: string;
  created_at: string;
}

const BlogPost = () => {
  const { slug, id } = useParams();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [toc, setToc] = useState<
    Array<{ text: string; id: string; active?: boolean }>
  >([]);

  const [comments, setComments] = useState<Comment[]>([]);
  const [submittingComment, setSubmittingComment] = useState(false);

  const [commentFormData, setCommentFormData] = useState({
    name: "",
    email: "",
    comment: "",
  });

  // Fetch Blog
  useEffect(() => {
    const fetchPost = async () => {
      try {
        const query = slug ? `slug=${slug}` : `id=${id}`;
        const res = await fetch(`${API_BASE_URL}/public-blogs.php?${query}`);
        const txt = await res.text();

        let data;
        try {
          data = JSON.parse(txt);
        } catch {
          throw new Error("Invalid JSON from server");
        }

        if (data.success && data.data) setPost(data.data);
        else setError("Blog not found");
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [slug, id]);

  // Fetch comments
  useEffect(() => {
    if (!post?.id) return;

    const fetchComments = async () => {
      const res = await fetch(`${API_BASE_URL}/comments.php?blog_id=${post.id}`);
      const data = await res.json();
      if (data.success) setComments(data.data);
    };

    fetchComments();
  }, [post?.id]);

  // Generate table of contents and add IDs to actual headings
  useEffect(() => {
    if (!post?.content) return;

    // Wait for content to be rendered in the DOM
    setTimeout(() => {
      const contentDiv = document.querySelector('.blog-content');
      if (!contentDiv) return;

      const h2s = contentDiv.querySelectorAll("h2");

      const tocItems = Array.from(h2s).map((h, idx) => {
        const id =
          h.id ||
          `section-${idx}-${h.textContent
            ?.toLowerCase()
            .replace(/\s+/g, "-")
            .replace(/[^\w-]/g, "")}`;

        h.setAttribute("id", id);
        return { text: h.textContent || "", id };
      });

      setToc(tocItems);
    }, 100);
  }, [post?.content]);

  // Scroll-spy TOC
  useEffect(() => {
    if (!toc.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.getAttribute("id");
          if (entry.isIntersecting) {
            setToc((prev) =>
              prev.map((item) => ({
                ...item,
                active: item.id === id,
              }))
            );
          }
        });
      },
      { threshold: 0.4 }
    );

    toc.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [toc]);

  // Submit Comment
  const handleCommentSubmit = async (e: any) => {
    e.preventDefault();
    if (!post?.id) return;

    setSubmittingComment(true);

    try {
      const res = await fetch(`${API_BASE_URL}/comments.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blog_post_id: post.id, ...commentFormData }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success("Comment submitted!");
        setCommentFormData({ name: "", email: "", comment: "" });
      }
    } finally {
      setSubmittingComment(false);
    }
  };

  // UI – Loading
  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-10 h-10 animate-spin text-blue-700" />
      </div>
    );

  // UI – Error
  if (error || !post)
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-4">{error}</h2>
          <Link to="/resources" className="text-blue-600 underline">
            Go back to resources
          </Link>
        </div>
      </div>
    );

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      {/* FULL RESPONSIVE LAYOUT */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-10 lg:py-16 flex flex-col lg:flex-row gap-10">

        {/* LEFT SIDEBAR — TOC */}
        <aside className="w-full lg:w-64 flex-shrink-0">
          <div className="bg-white border border-gray-200 rounded-xl shadow p-5 sticky top-24">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Table of Contents
            </h3>

            <ul className="space-y-2">
              {toc.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`text-sm block transition ${item.active
                      ? "text-blue-700 font-semibold"
                      : "text-gray-600 hover:text-blue-600"
                      }`}
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* RIGHT SIDE — BLOG CONTENT */}
        <article className="flex-1">
          {/* CARD LAYOUT */}
          <div className="bg-white rounded-xl shadow border border-gray-200 p-6 md:p-10">

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
              {post.title}
            </h1>

            {/* Author */}
            <div className="mt-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center">
                {post.author_photo ? (
                  <img
                    src={post.author_photo}
                    alt={post.author}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.currentTarget.parentElement!.innerHTML = `<div class="w-full h-full flex items-center justify-center bg-blue-600 text-white font-semibold text-lg">${post.author.charAt(0).toUpperCase()}</div>`;
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-600 text-white font-semibold text-lg">
                    {post.author.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div>
                <p className="font-semibold text-gray-900">{post.author}</p>
                <p className="text-sm text-gray-500">{post.author_title}</p>
              </div>
            </div>

            {/* Date */}
            <div className="mt-3 text-sm text-gray-500">
              {new Date(post.created_at).toLocaleDateString()} • {post.views} views
            </div>

            {/* Featured Image */}
            {post.featured_image && (
              <img
                src={post.featured_image}
                alt={post.title}
                className="w-full rounded-xl mt-8 mb-10 shadow border border-gray-200 object-cover max-h-[420px]"
                onError={(e) => {
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&h=420&fit=crop';
                }}
              />
            )}

            {/* Blog Content */}
            <div
              className="blog-content prose prose-lg max-w-none text-gray-800 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />

            {/* Tags */}
            {post.tags && (
              <div className="mt-10 flex flex-wrap gap-2">
                {post.tags.split(",").map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                  >
                    {tag.trim()}
                  </span>
                ))}
              </div>
            )}

            {/* SHARE */}
            <div className="mt-10">
              <h3 className="font-semibold text-lg text-gray-900 mb-3">
                Share this article
              </h3>

              <div className="flex gap-3">
                <button
                  onClick={() =>
                    window.open(
                      `https://www.facebook.com/sharer/sharer.php?u=${location.href}`
                    )
                  }
                  className="p-2 bg-blue-600 text-white rounded-lg"
                >
                  <FacebookIcon className="w-5 h-5" />
                </button>

                <button
                  onClick={() =>
                    window.open(
                      `https://www.linkedin.com/sharing/share-offsite/?url=${location.href}`
                    )
                  }
                  className="p-2 bg-blue-700 text-white rounded-lg"
                >
                  <LinkedinIcon className="w-5 h-5" />
                </button>

                <button
                  onClick={() =>
                    window.open(
                      `https://api.whatsapp.com/send?text=${post.title} - ${location.href}`
                    )
                  }
                  className="p-2 bg-green-600 text-white rounded-lg"
                >
                  <MessageCircle className="w-5 h-5" />
                </button>

                <button
                  onClick={() =>
                    (window.location.href = `mailto:?subject=${post.title}&body=${location.href}`)
                  }
                  className="p-2 bg-gray-700 text-white rounded-lg"
                >
                  <Mail className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* COMMENTS */}
            {comments.length > 0 && (
              <div className="mt-14">
                <h3 className="text-2xl font-semibold text-gray-900 mb-6">
                  Comments ({comments.length})
                </h3>

                <div className="space-y-4">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="bg-gray-50 rounded-xl p-4 border border-gray-200"
                    >
                      <p className="font-semibold text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(c.created_at).toLocaleDateString()}
                      </p>
                      <p className="mt-2 text-gray-700">{c.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* COMMENT FORM */}
            <div className="mt-14">
              <h3 className="text-2xl font-semibold text-gray-900 mb-6">
                Leave a Comment
              </h3>

              <form onSubmit={handleCommentSubmit} className="space-y-4">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={commentFormData.name}
                  onChange={(e) =>
                    setCommentFormData({ ...commentFormData, name: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-xl px-4 py-3"
                />

                <input
                  type="email"
                  required
                  placeholder="Email Address"
                  value={commentFormData.email}
                  onChange={(e) =>
                    setCommentFormData({ ...commentFormData, email: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-xl px-4 py-3"
                />

                <textarea
                  rows={5}
                  required
                  placeholder="Write your comment..."
                  value={commentFormData.comment}
                  onChange={(e) =>
                    setCommentFormData({
                      ...commentFormData,
                      comment: e.target.value,
                    })
                  }
                  className="w-full border border-gray-300 rounded-xl px-4 py-3"
                ></textarea>

                <button
                  type="submit"
                  disabled={submittingComment}
                  className="bg-blue-700 text-white px-6 py-3 rounded-xl hover:bg-blue-800 transition disabled:bg-gray-400"
                >
                  {submittingComment ? "Submitting..." : "Post Comment"}
                </button>
              </form>
            </div>

          </div>
        </article>
      </div>
    </div>
  );
};

export default BlogPost;
