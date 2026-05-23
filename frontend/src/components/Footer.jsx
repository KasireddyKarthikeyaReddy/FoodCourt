import { Link } from 'react-router-dom';
import { FiInstagram, FiTwitter, FiFacebook, FiYoutube, FiMail, FiPhone, FiMapPin } from 'react-icons/fi';
import './Footer.css';

const Footer = () => (
  <footer className="footer">
    <div className="footer-top container">
      <div className="footer-brand">
        <Link to="/" className="footer-logo">🍽️ Food<span>Court</span></Link>
        <p>Your one-stop destination for the best food from the finest restaurants. Order online, track in real-time.</p>
        <div className="footer-socials">
          <a href="#" aria-label="Instagram" className="social-icon"><FiInstagram /></a>
          <a href="#" aria-label="Twitter" className="social-icon"><FiTwitter /></a>
          <a href="#" aria-label="Facebook" className="social-icon"><FiFacebook /></a>
          <a href="#" aria-label="YouTube" className="social-icon"><FiYoutube /></a>
        </div>
      </div>

      <div className="footer-links-group">
        <h4>Quick Links</h4>
        <ul>
          <li><Link to="/">Home</Link></li>
          <li><Link to="/restaurants">Restaurants</Link></li>
          <li><Link to="/orders">My Orders</Link></li>
          <li><Link to="/register">Become a Vendor</Link></li>
        </ul>
      </div>

      <div className="footer-links-group">
        <h4>Cuisines</h4>
        <ul>
          <li><Link to="/restaurants?cuisine=South Indian">South Indian</Link></li>
          <li><Link to="/restaurants?cuisine=Chinese">Chinese</Link></li>
          <li><Link to="/restaurants?cuisine=Fast Food">Fast Food</Link></li>
          <li><Link to="/restaurants?cuisine=Italian">Italian</Link></li>
          <li><Link to="/restaurants?cuisine=Healthy">Healthy & Vegan</Link></li>
        </ul>
      </div>

      <div className="footer-contact">
        <h4>Contact Us</h4>
        <ul>
          <li><FiMapPin /> Downtown Mall, Block A, City Center</li>
          <li><FiPhone /> +91 98765 43200</li>
          <li><FiMail /> hello@foodcourt.in</li>
        </ul>
        <div className="footer-apps">
          <a href="#" className="app-badge">📱 App Store</a>
          <a href="#" className="app-badge">🤖 Google Play</a>
        </div>
      </div>
    </div>

    <div className="footer-bottom">
      <div className="container footer-bottom-inner">
        <p>© 2025 FoodCourt. All rights reserved.</p>
        <div className="footer-legal">
          <a href="#">Privacy Policy</a>
          <a href="#">Terms of Service</a>
          <a href="#">Refund Policy</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
