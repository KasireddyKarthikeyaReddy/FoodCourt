import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSearch, FiFilter, FiX } from 'react-icons/fi';
import API from '../api/axios';
import RestaurantCard from '../components/RestaurantCard';
import './RestaurantList.css';

const CUISINES = ['All', 'South Indian', 'Chinese', 'Fast Food', 'Italian', 'Mughlai', 'Healthy', 'Thai', 'American'];
const PRICE_RANGES = ['All', '$', '$$', '$$$', '$$$$'];
const RATINGS = ['All', '4+', '4.5+'];
const SORT_OPTIONS = [
  { value: '', label: 'Recommended' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'deliveryTime', label: 'Fastest Delivery' },
];

const RestaurantList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [cuisine, setCuisine] = useState(searchParams.get('cuisine') || '');
  const [price, setPrice] = useState('');
  const [rating, setRating] = useState('');

  const fetchRestaurants = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (cuisine && cuisine !== 'All') params.set('cuisine', cuisine);
      if (price && price !== 'All') params.set('price', price);
      if (rating && rating !== 'All') params.set('rating', rating.replace('+', ''));
      const { data } = await API.get(`/restaurants?${params.toString()}&limit=20`);
      setRestaurants(data.restaurants);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, cuisine, price, rating]);

  useEffect(() => {
    const timer = setTimeout(fetchRestaurants, 400);
    return () => clearTimeout(timer);
  }, [fetchRestaurants]);

  const clearFilters = () => { setSearch(''); setCuisine(''); setPrice(''); setRating(''); };
  const hasFilters = search || (cuisine && cuisine !== 'All') || (price && price !== 'All') || (rating && rating !== 'All');

  return (
    <div className="rl-page">
      {/* Page Header */}
      <div className="rl-header">
        <div className="container rl-header-inner">
          <div>
            <h1>Explore Restaurants</h1>
            <p>{total} restaurants found{cuisine && cuisine !== 'All' ? ` for "${cuisine}"` : ''}</p>
          </div>
          <button className="btn btn-secondary" onClick={() => setShowFilters(!showFilters)}>
            <FiFilter /> Filters {hasFilters && <span className="filter-dot" />}
          </button>
        </div>
      </div>

      <div className="container rl-body">
        {/* Search Bar */}
        <div className="search-wrap">
          <div className="search-input-wrap">
            <FiSearch className="search-icon" />
            <input
              id="restaurant-search"
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search restaurants, cuisines, or dishes..."
              className="search-input"
            />
            {search && <button className="search-clear" onClick={() => setSearch('')}><FiX /></button>}
          </div>
          {hasFilters && (
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}><FiX /> Clear All</button>
          )}
        </div>

        {/* Cuisine Pills */}
        <div className="cuisine-pills">
          {CUISINES.map(c => (
            <button key={c} onClick={() => setCuisine(c === 'All' ? '' : c)} className={`tag ${(cuisine === c || (c === 'All' && !cuisine)) ? 'active' : ''}`}>
              {c}
            </button>
          ))}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="filter-panel animate-slide-down">
            <div className="filter-row">
              <div className="filter-group">
                <label className="filter-label">Price Range</label>
                <div className="filter-options">
                  {PRICE_RANGES.map(p => (
                    <button key={p} className={`tag ${price === p || (p === 'All' && !price) ? 'active' : ''}`} onClick={() => setPrice(p === 'All' ? '' : p)}>{p}</button>
                  ))}
                </div>
              </div>
              <div className="filter-group">
                <label className="filter-label">Minimum Rating</label>
                <div className="filter-options">
                  {RATINGS.map(r => (
                    <button key={r} className={`tag ${rating === r || (r === 'All' && !rating) ? 'active' : ''}`} onClick={() => setRating(r === 'All' ? '' : r)}>{r} ⭐</button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="grid grid-3">
            {[...Array(9)].map((_, i) => <div key={i} className="skeleton" style={{ height: 320, borderRadius: 'var(--radius-lg)' }} />)}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>No restaurants found</h3>
            <p>Try adjusting your search or filters</p>
            <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
          </div>
        ) : (
          <div className="grid grid-3">
            {restaurants.map(r => <RestaurantCard key={r._id} restaurant={r} />)}
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantList;
