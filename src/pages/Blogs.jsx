/**
 * Blogs.jsx — Blog listing page
 */
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import BlogCard from '../components/BlogCard';
import { getBlogs } from '../data/blogs';

const Blogs = () => {
  useEffect(() => { document.title = 'Blog | LCAL'; }, []);

  const blogs = getBlogs();

  return (
    <>
      <div className="page-header">
        <div className="container">
          <p className="page-header__breadcrumb">
            <Link to="/">Home</Link>
            <span> &rsaquo; Blogs</span>
          </p>
          <h1 className="page-header__title">Blog</h1>
        </div>
      </div>

      <section className="section section--bg" aria-label="Blog posts">
        <div className="container">
          {blogs.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontFamily: 'Inter, sans-serif' }} role="status">
              No blog posts available right now.
            </p>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '24px',
            }}>
              {blogs.map((b, i) => (
                <BlogCard key={b.id} blog={b} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Blogs;
