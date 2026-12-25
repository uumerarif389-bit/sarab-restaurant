import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  MapPin,
  QrCode,
  Utensils,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

function formatPrice(price) {
  return `PKR ${new Intl.NumberFormat('en-PK', {
    maximumFractionDigits: 0,
  }).format(price)}`;
}

function formatDate(date) {
  if (!date) return 'To be confirmed';

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime())) return date;

  return new Intl.DateTimeFormat('en-PK', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsedDate);
}

function ReservationPass({ reservation, onNewBooking }) {
  const passRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const table =
    reservation.table && typeof reservation.table === 'object'
      ? reservation.table.tableNumber
      : reservation.tableNumber || 'To be confirmed';
  const specialRequests = reservation.specialRequests || [];
  const preOrder = reservation.preOrder || [];
  const preOrderTotal =
    reservation.totalPreOrderAmount ??
    preOrder.reduce((total, item) => total + item.price * item.qty, 0);
  const status = reservation.status || 'Pending';

  async function savePass() {
    if (saving) return;
    if (!passRef.current) {
      setSaveError('The reservation pass is not ready to save. Please try again.');
      return;
    }

    setSaving(true);
    setSaveError('');

    try {
      const { toPng } = await import('html-to-image');
      const imageUrl = await toPng(passRef.current, {
        backgroundColor: '#0f0f0f',
        pixelRatio: 2,
        filter: (node) =>
          !(
            node instanceof HTMLElement &&
            node.classList.contains('pass-actions')
          ),
      });
      const downloadLink = document.createElement('a');
      downloadLink.href = imageUrl;
      downloadLink.download = `sarab-pass-${reservation.bookingId}.png`;
      downloadLink.style.display = 'none';
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
    } catch (error) {
      console.error('Could not save the reservation pass:', error);
      setSaveError('Could not save the reservation pass. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="reservation-pass-print-area">
      <article className="reservation-pass reservation-ticket" ref={passRef}>
        <div className="ticket-top-rule" aria-hidden="true" />
        <header className="ticket-header">
          <a className="ticket-brand" href="#hero" aria-label="Sarab home">
            <span className="ticket-brand-mark">
              <Utensils size={19} aria-hidden="true" />
            </span>
            <span>
              <strong>Sarab</strong>
              <small>Fine dining · Karachi</small>
            </span>
          </a>
          <span className={`ticket-status status-${status.toLowerCase()}`}>
            <CheckCircle2 size={15} aria-hidden="true" />
            {status}
          </span>
        </header>

        <div className="ticket-booking-reference">
          <div>
            <span className="ticket-eyebrow">Your reservation pass</span>
            <h2>{reservation.bookingId}</h2>
          </div>
          <span className="ticket-reference-mark">SR · PK</span>
        </div>

        <div className="ticket-perforation" aria-hidden="true">
          <span />
          <span />
        </div>

        <div className="ticket-content">
          <div className="ticket-details">
            <div className="ticket-welcome">
              <span className="site-eyebrow">A place prepared for you</span>
              <h3>We look forward to welcoming you.</h3>
            </div>

            <dl className="ticket-details-grid">
              <div>
                <dt>Guest</dt>
                <dd>{reservation.customerName}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{reservation.phone}</dd>
              </div>
              {reservation.email && (
                <div className="ticket-detail-wide">
                  <dt>Email</dt>
                  <dd>{reservation.email}</dd>
                </div>
              )}
              <div>
                <dt>Date</dt>
                <dd>{formatDate(reservation.date)}</dd>
              </div>
              <div>
                <dt>Time · PKT</dt>
                <dd>{reservation.timeSlot}</dd>
              </div>
              <div>
                <dt>Dining zone</dt>
                <dd>{reservation.zone}</dd>
              </div>
              <div>
                <dt>Table</dt>
                <dd>{table}</dd>
              </div>
              <div>
                <dt>Guests</dt>
                <dd>{reservation.guests}</dd>
              </div>
            </dl>

            {specialRequests.length > 0 && (
              <div className="ticket-extra">
                <h4>Special requests</h4>
                <p>{specialRequests.join(' · ')}</p>
              </div>
            )}

            {reservation.notes && (
              <div className="ticket-extra">
                <h4>A note for our team</h4>
                <p>{reservation.notes}</p>
              </div>
            )}

            {preOrder.length > 0 && (
              <div className="ticket-extra ticket-preorder">
                <h4>Prepared for your table</h4>
                <ul>
                  {preOrder.map((item) => (
                    <li key={item.menuItem?._id || item.menuItem || item.name}>
                      <span>
                        {item.name} <em>× {item.qty}</em>
                      </span>
                      <strong>{formatPrice(item.price * item.qty)}</strong>
                    </li>
                  ))}
                </ul>
                <div className="ticket-preorder-total">
                  <span>Pre-order total</span>
                  <strong>{formatPrice(preOrderTotal)}</strong>
                </div>
              </div>
            )}
          </div>

          <aside className="ticket-qr-panel">
            <div className="ticket-qr-frame">
              <QRCodeCanvas
                bgColor="#0f0f0f"
                fgColor="#d4af37"
                size={140}
                value={reservation.bookingId}
                level="H"
                includeMargin
              />
            </div>
            <span className="ticket-qr-label">
              <QrCode size={14} aria-hidden="true" />
              Your table pass
            </span>
            <p>Show this QR code to our team when you arrive.</p>
            <div className="ticket-location">
              <MapPin size={14} aria-hidden="true" />
              <span>Karachi, Pakistan</span>
            </div>
          </aside>
        </div>

        <footer className="pass-actions">
          <button
            className="site-button pass-save-button"
            type="button"
            onClick={savePass}
            disabled={saving}
          >
            <Download size={17} aria-hidden="true" />
            {saving ? 'Saving…' : 'Save pass'}
          </button>
          <button
            className="pass-secondary-button"
            type="button"
            onClick={onNewBooking}
          >
            Make another reservation
          </button>
        </footer>
      </article>
      {saveError && (
        <p className="booking-message booking-error" role="alert">
          {saveError}
        </p>
      )}
    </div>
  );
}

export default ReservationPass;
