import React from 'react';
import { Link } from 'react-router-dom'; // for navigation

const ProductCard = ({ title }) => {
    return (
        <article style={styles.card}>
            <h1 style={styles.title}>{title}</h1>
        </article>
    );
};

const styles = {
    card: {
        border: '1px solid #ccc',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 20px',
        borderRadius: '8px'
    },
    title: {
        margin: 0,
        fontSize: '1.8rem'
    },
    nav: {
        display: 'flex',
        gap: '15px'
    },
    link: {
        color: 'white',
        textDecoration: 'none',
        fontWeight: 'bold'
    }
};

export default ProductCard;
