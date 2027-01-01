/** An empty frame until the organizers choose a picture for each role */
export function RolePicture() {
  return (
    <div data-picture aria-hidden="true" className="role-picture">
      <svg viewBox="0 0 130 100">
        <path d="M0 0H130V100H0Z" fill="none" stroke="currentColor" strokeWidth={7} />
        <path d="M10 90L48 38L74 70L92 50L120 90Z" fill="currentColor" />
        <circle cx={100} cy={26} r={10} fill="currentColor" />
      </svg>
      Picture goes here
    </div>
  );
}
