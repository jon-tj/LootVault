import { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from "../js/AuthContext";

// --- Decode JWT without external libraries ---
const decodeJwt = (token) => {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
};

const ProductReviewContainer = ({ productId, isUserLoggedIn }) => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [body, setBody] = useState('');
    const [rating, setRating] = useState(5);
    const [error, setError] = useState('');
    const [userId, setUserId] = useState(null); // 👈 add this
    const { token } = useContext(AuthContext);

    // --- Decode token for userId ---
    useEffect(() => {
        if (token) {
            const decoded = decodeJwt(token);
            if (decoded && decoded.nameid) {
                setUserId(decoded.nameid); // 👈 matches ClaimTypes.NameIdentifier
            } else if (decoded && decoded.sub) {
                setUserId(decoded.sub); // fallback if backend uses "sub"
            }
        }
    }, [token]);

    // --- Fetch reviews ---
    useEffect(() => {
        const fetchReviews = async () => {
            try {
                const res = await fetch(`/api/reviews/products/${productId}`);
                if (!res.ok) throw new Error('Failed to fetch reviews');
                const data = await res.json();
                setReviews(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchReviews();
    }, [productId]);

    // --- Handle new review ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!body.trim()) return setError('Review cannot be empty');

        try {
            const res = await fetch(`/api/reviews`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify({ body, rating, productId }),
            });
            if (!res.ok) throw new Error('Failed to post review');
            const newReview = await res.json();
            setReviews((prev) => [newReview, ...prev]);
            setBody('');
            setRating(5);
            setError('');
        } catch (err) {
            console.error(err);
            setError('Something went wrong while posting review.');
        }
    };

    // --- Handle like toggle ---
    const handleLike = async (reviewId) => {
        if (!isUserLoggedIn) return;
        try {
            const res = await fetch(`/api/reviews/${reviewId}/like`, {
                method: 'POST',
                headers: { "Authorization": `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to like review');
            setReviews((prev) =>
                prev.map((r) =>
                    r.id === reviewId ? { ...r, likes: (r.likes || 0) + 1 } : r
                )
            );
        } catch (err) {
            console.error(err);
        }
    };

    // --- Handle delete ---
    const handleDelete = async (reviewId) => {
        if (!window.confirm('Are you sure you want to delete this review?')) return;
        try {
            const res = await fetch(`/api/reviews/${reviewId}`, {
                method: 'DELETE',
                headers: { "Authorization": `Bearer ${token}` },
            });
            if (!res.ok) throw new Error('Failed to delete review');
            setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        } catch (err) {
            console.error(err);
            alert('Could not delete review.');
        }
    };

    if (loading) return <p>Loading reviews...</p>;

    return (
        <section className="reviews-container" style={{ marginTop: '2rem' }}>
            {reviews.length === 0 ? (
                <p>No reviews exist, be the first to review this product!</p>
            ) : (
                reviews.map((review) => (
                    <article
                        key={review.id}
                        style={{
                            border: '1px solid #ddd',
                            borderRadius: '8px',
                            padding: '1rem',
                            marginBottom: '1rem',
                            backgroundColor: '#fff',
                        }}
                    >
                        <p style={{ fontWeight: 'bold' }}>{review.author}</p>
                        <p>{'⭐'.repeat(review.rating)} ({review.rating}/5)</p>
                        <p>{review.body}</p>

                        <div style={{ marginTop: '0.5rem', display: 'flex', gap: '1rem' }}>
                            {isUserLoggedIn ? (
                                <>
                                    <button
                                        onClick={() => handleLike(review.id)}
                                        style={{
                                            border: 'none',
                                            background: 'transparent',
                                            color: '#007BFF',
                                            cursor: 'pointer',
                                        }}
                                    >
                                        👍 {review.likes || 0}
                                    </button>

                                    {/* 👇 Only show delete if this is the user's review */}
                                    {review.authorId === userId && (
                                        <button
                                            onClick={() => handleDelete(review.id)}
                                            style={{
                                                border: 'none',
                                                background: 'transparent',
                                                color: 'red',
                                                cursor: 'pointer',
                                            }}
                                        >
                                            🗑 Delete
                                        </button>
                                    )}
                                </>
                            ) : (
                                <Link to="/login" style={{ color: '#007BFF' }}>
                                    Login to like reviews
                                </Link>
                            )}
                        </div>
                    </article>
                ))
            )}

            {isUserLoggedIn ? (
                <form
                    onSubmit={handleSubmit}
                    style={{
                        marginTop: '2rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                    }}
                >
                    <h3>Write a review</h3>
                    {error && <p style={{ color: 'red' }}>{error}</p>}
                    <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Share your thoughts about this product..."
                        rows={4}
                        required
                    />
                    <label>
                        Rating:{' '}
                        <select
                            value={rating}
                            onChange={(e) => setRating(Number(e.target.value))}
                        >
                            {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                    {n}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button
                        type="submit"
                        style={{
                            backgroundColor: '#007BFF',
                            color: '#fff',
                            border: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            alignSelf: 'flex-start',
                        }}
                    >
                        Submit Review
                    </button>
                </form>
            ) : (
                <p>
                    <Link to="/login" style={{ color: '#007BFF' }}>
                        Login to write a review
                    </Link>
                </p>
            )}
        </section>
    );
};

export default ProductReviewContainer;
