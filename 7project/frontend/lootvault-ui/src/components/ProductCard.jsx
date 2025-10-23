import { Link } from 'react-router-dom';
import { PriceTag } from './PriceTag';

const ProductCard = ({
    title,
    description,
    href,
    price,
    priceBeforeCampaign = -1,
    category,
    img,
}) => {

    const styles = {
        card: {
            display: 'flex',
            flexDirection: 'column',
            border: '1px solid #ccc',
            borderRadius: '8px',
            backgroundColor: 'white'
        },
        image: {
            width: '100%',
            objectFit: 'cover',
            maxHeight: '300px', // fixed height or adjust to your design
        },
        content: {
            flex: '1 1 auto',
            padding: '10px',
        },
        cardFooter: {
            paddingTop: '10px',
            marginTop: '-15px',
            borderTop: '1px solid #eee',
            marginRight: 'auto'
        },
        title: {
            margin: 0,
            fontSize: '1.4rem',
        }
    };

    return (
        <Link to={href} style={styles.card}
            className={`card noselect`}
        >
            {img && <img src={img} alt={title} style={styles.image} />}
            <div style={styles.content}>
                <h1 style={styles.title} className='noselect text-link'>
                    {title}
                </h1>
                {description && <p style={styles.description}>{description}</p>}
            </div>
            <section style={styles.cardFooter}>
                {price && PriceTag({ price, priceBeforeCampaign })}
                {category && <p style={styles.category}>Category: {category}</p>}
            </section>
        </Link>
    );
};

export default ProductCard;
