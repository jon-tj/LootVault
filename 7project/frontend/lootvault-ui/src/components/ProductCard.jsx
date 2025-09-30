import { Link } from 'react-router-dom'; // for navigation

const ProductCard = ({ title, description, href, price, category, img, icon, selected }) => {

    const styles = {

        title: {
            margin: 0,
            fontSize: '1.4rem'
        },
        nav: {
            display: 'flex',
            gap: '15px'
        },
        image: {
            width: '100%',
            height: 'auto',
            borderRadius: '8px'
        }
    };

    return (
        <Link to={href} style={styles.card}
            className={`card noselect ${selected ? 'selected' : ''}`}
        >
            {img && <img src={img} alt={title} style={styles.image} />}
            <h1 style={styles.title} className='noselect text-link'>
                {icon && <span className={`icon-${icon}`} style={{ marginRight: '8px' }}>{icon}</span>}
                {title}
            </h1>
            {description && <p style={styles.description}>{description}</p>}
            {price && <p style={styles.price}>Price: {price}<span>&nbsp;kr</span></p>}
            {category && <p style={styles.category}>Category: {category}</p>}
            {selected && <p className='unselect'>❌</p>}
        </Link>
    );
};


export default ProductCard;
