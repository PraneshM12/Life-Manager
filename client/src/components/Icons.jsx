// Small line icons drawn as inline SVG (no emoji, no icon font).
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
};

const make = (children) =>
  function Icon({ size = 20, ...rest }) {
    return (
      <svg {...base} width={size} height={size} {...rest}>
        {children}
      </svg>
    );
  };

export const IconDashboard = make(
  <>
    <rect x="3.5" y="3.5" width="7" height="8" rx="1" />
    <rect x="13.5" y="3.5" width="7" height="5" rx="1" />
    <rect x="13.5" y="11.5" width="7" height="9" rx="1" />
    <rect x="3.5" y="14.5" width="7" height="6" rx="1" />
  </>
);
export const IconTasks = make(
  <>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
    <path d="M8 12.5l2.8 2.8L16 9.5" />
  </>
);
export const IconGoals = make(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.5" />
    <circle cx="12" cy="12" r="0.8" />
  </>
);
export const IconExpenses = make(
  <>
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M3 10h18" />
    <path d="M16.5 14.5h1.5" />
  </>
);
export const IconCalendar = make(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </>
);
export const IconSettings = make(
  <>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </>
);
export const IconUsers = make(
  <>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
    <path d="M16 5.2a3 3 0 010 5.6M18 14c1.8.7 3 2.3 3 5" />
  </>
);
export const IconEdit = make(
  <>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M13.5 6.5l4 4" />
  </>
);
export const IconTrash = make(
  <>
    <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" />
    <path d="M10 11v6M14 11v6" />
  </>
);
export const IconClock = make(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>
);
export const IconCheck = make(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconChevronLeft = make(<path d="M14.5 6L8.5 12l6 6" />);
export const IconChevronRight = make(<path d="M9.5 6l6 6-6 6" />);
export const IconClose = make(<path d="M6 6l12 12M18 6L6 18" />);
export const IconBell = make(
  <>
    <path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15l1.5-2z" />
    <path d="M10 20.5a2 2 0 004 0" />
  </>
);
