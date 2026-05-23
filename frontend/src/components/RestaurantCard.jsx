import { Link } from 'react-router-dom';
import { FiStar, FiClock, FiMapPin } from 'react-icons/fi';
import './RestaurantCard.css';

const RestaurantCard = ({ restaurant }) => {
  const { _id, name, image, cuisine, rating, reviewCount, deliveryTime, priceRange, isOpen, isFeatured, tags } = restaurant;

  return (
    <Link to={`/restaurants/${_id}`} className="restaurant-card card animate-fade-in">
      <div className="rc-image-wrap">
        <img src={image} alt={name} className="rc-image" loading="lazy" />
        <div className="rc-overlay" />
        {isFeatured && <span className="rc-featured-badge">⭐ Featured</span>}
        <span className={`rc-open-badge ${isOpen ? 'open' : 'closed'}`}>{isOpen ? 'Open' : 'Closed'}</span>
        <div className="rc-price-range">{priceRange}</div>
      </div>
      <div className="rc-body">
        <div className="rc-header">
          <h3 className="rc-name">{name}</h3>
          <div className="rc-rating">
            <FiStar fill="currentColor" size={13} />
            <span>{rating?.toFixed(1)}</span>
            <span className="rc-review-count">({reviewCount})</span>
          </div>
        </div>
        <div className="rc-cuisine">
          {cuisine.slice(0, 3).map(c => <span key={c} className="tag">{c}</span>)}
        </div>
        <div className="rc-meta">
          <span><FiClock size={13} /> {deliveryTime}</span>
          <span className="rc-divider">•</span>
          <span><FiMapPin size={13} /> Food Court</span>
        </div>
      </div>
    </Link>
  );
};

export default RestaurantCard;
