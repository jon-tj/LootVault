import { Link } from 'react-router-dom'; // for navigation

const IconCard = ({ title, href, icon, selected }) => {

    const styles = {

        title: {
            margin: 0,
            fontSize: '1.4rem'
        }
    };

    return (
        <Link to={href} style={styles.card}
            className={`card noselect ${selected ? 'selected' : ''}`}
        >
            <h1 style={styles.title} className='noselect text-link'>
                {icon && <span className={`icon-${icon}`} style={{ marginRight: '8px' }}>{icon}</span>}
                {title}
            </h1>
            {selected && <p className='unselect'>❌</p>}
        </Link>
    );
};


export default IconCard;
