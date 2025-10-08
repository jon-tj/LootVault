import React from 'react';
import { Link } from 'react-router-dom'; // for navigation

const Header = () => {
  return (
    <header style={styles.header} className='noselect'>
      <Link style={styles.link} to="/">
        <h1 style={styles.title}>Loot Vault</h1>
      </Link>
      <nav style={styles.nav}>
        <Link style={styles.link} to="/">Home</Link>
        <Link style={styles.link} to="/cart">Cart</Link>
        <Link style={styles.link} to="/login">Login</Link>
      </nav>
    </header>
  );
};

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 20px',
    backgroundColor: '#222',
    color: 'white'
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

export default Header;
