/**
 * BlogPost.jsx — Legacy route handler; external posts open on their source platform.
 * Redirects any /blogs/:slug request back to /blogs.
 */
import { Navigate } from 'react-router-dom';

const BlogPost = () => <Navigate to="/blogs" replace />;

export default BlogPost;
