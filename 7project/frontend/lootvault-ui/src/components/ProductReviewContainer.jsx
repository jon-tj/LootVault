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
    const [hover, setHover] = useState(0);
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
        <section className="reviews-container">
            {reviews.length === 0 && <p>No reviews exist, be the first to review this product!</p>}
            {isUserLoggedIn ? (
                <form
                    onSubmit={handleSubmit}
                >
                    {error && <p style={{ color: "red" }}>{error}</p>}
                    <div style={{ width: "100%", backgroundColor: "white", border: "1px solid gray", borderRadius: "1em", overflow: "hidden", boxShadow: "0px 2px 6px rgba(17, 34, 51, 0.22)" }}>
                        <textarea
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            placeholder="Share your thoughts about this product..."
                            rows={4}
                            required
                            style={{
                                border: "none", padding: "1em", outline: "none", width: "calc(100% - 2em)", resize: "none",
                                fontFamily: "Arial, sans-serif"
                            }}
                        />

                        {/* Star Rating */}
                        <div style={{ padding: "0.5em 1em", display: "flex", alignItems: "center" }}>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    type="button"
                                    key={star}
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHover(star)}
                                    onMouseLeave={() => setHover(0)}
                                    style={{ transition: "color: 0.2s", color: star <= (hover || rating) ? "#2a9d8f" : "#ccc", backgroundColor: 'transparent', border: 'none', fontSize: '1.5em' }}
                                > ★
                                </button>
                            ))}
                            <button
                                type="submit"
                                className="b-primary"
                                style={{ marginLeft: "auto" }}
                            >
                                Submit Review
                            </button>
                        </div>
                    </div>

                </form>
            ) : (
                <p>
                    <Link to="/login">
                        Login to write a review
                    </Link>
                </p>
            )}<div className='reviews-container' style={{ marginTop: "2em" }}>
                {reviews.map((review) => (
                    <article
                        key={review.id}
                        style={{
                            border: '1px solid #ddd',
                            borderRadius: '1em',
                            padding: '1rem',
                            marginBottom: '1rem',
                            backgroundColor: '#fff',
                            overflow: 'hidden',
                        }}
                    >
                        <p style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>{review.author}</p>


                        <p style={{ marginBottom: '0.5rem' }}>{review.body}</p>

                        {/* Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>

                            {/* Star Rating */}
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <span
                                        key={star}
                                        style={{
                                            color: star <= review.rating ? "#2a9d8f" : "#ccc",
                                            fontSize: '1.5em',
                                            marginRight: '0.1em'
                                        }}
                                    >
                                        ★
                                    </span>
                                ))}
                                <span style={{ marginLeft: '0.5em', color: '#555' }}>({review.rating}/5)</span>
                            </div>
                            {isUserLoggedIn ? (
                                <>
                                    <button
                                        onClick={() => handleLike(review.id)}
                                        style={{
                                            border: 'none',
                                            background: 'transparent',
                                            color: '#2a9d8f',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            fontWeight: 'bold'
                                        }}
                                    >
                                        👍 {review.likes || 0}
                                    </button>

                                    {review.authorId === userId && (
                                        <button
                                            onClick={() => handleDelete(review.id)}
                                            style={{
                                                border: 'none',
                                                background: 'transparent',
                                                color: 'red',
                                                cursor: 'pointer',
                                                fontWeight: 'bold'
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
                ))}
            </div>
        </section>
    );
};

export default ProductReviewContainer;
