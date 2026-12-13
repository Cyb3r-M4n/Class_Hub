export function HolidaySnowfall() {
  return (
    <div className="holiday-snowfall" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => (
        <span className="holiday-snowflake" key={index}>❄</span>
      ))}
    </div>
  );
}

export function HolidayGarland() {
  return (
    <svg className="holiday-garland" viewBox="0 0 1280 70" preserveAspectRatio="none" focusable="false" aria-hidden="true">
      <path d="M0 5 C180 60 290 58 430 25 S690 8 820 34 S1080 66 1280 16" />
      <circle className="holiday-light holiday-light-berry" cx="105" cy="33" r="5" />
      <circle className="holiday-light holiday-light-gold" cx="250" cy="49" r="5" />
      <circle className="holiday-light holiday-light-green" cx="395" cy="34" r="5" />
      <circle className="holiday-light holiday-light-berry" cx="540" cy="14" r="5" />
      <circle className="holiday-light holiday-light-gold" cx="690" cy="17" r="5" />
      <circle className="holiday-light holiday-light-green" cx="840" cy="39" r="5" />
      <circle className="holiday-light holiday-light-berry" cx="990" cy="55" r="5" />
      <circle className="holiday-light holiday-light-gold" cx="1135" cy="46" r="5" />
      <circle className="holiday-light holiday-light-green" cx="1240" cy="24" r="5" />
    </svg>
  );
}

export function HolidayTrees() {
  return (
    <div className="home-preview-holiday-trees" aria-hidden="true">
      <svg className="home-holiday-tree home-holiday-tree-left" viewBox="0 0 120 190" focusable="false">
        <path className="holiday-tree-star" d="m60 2 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" />
        <path className="holiday-tree-pine" d="m60 20-20 35h13L31 86h15L23 123h23L13 163h94l-33-40h23L74 86h15L67 55h13z" />
        <path className="holiday-tree-trunk" d="M53 148h14v37H53z" />
        <circle className="holiday-tree-berry" cx="47" cy="76" r="4" />
        <circle className="holiday-tree-gold" cx="70" cy="93" r="4" />
        <circle className="holiday-tree-snow" cx="48" cy="119" r="4" />
        <circle className="holiday-tree-gold" cx="79" cy="137" r="4" />
      </svg>
      <svg className="home-holiday-tree home-holiday-tree-right" viewBox="0 0 120 190" focusable="false">
        <path className="holiday-tree-star" d="m60 2 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" />
        <path className="holiday-tree-pine" d="m60 20-20 35h13L31 86h15L23 123h23L13 163h94l-33-40h23L74 86h15L67 55h13z" />
        <path className="holiday-tree-trunk" d="M53 148h14v37H53z" />
        <circle className="holiday-tree-berry" cx="47" cy="76" r="4" />
        <circle className="holiday-tree-gold" cx="70" cy="93" r="4" />
        <circle className="holiday-tree-snow" cx="48" cy="119" r="4" />
        <circle className="holiday-tree-gold" cx="79" cy="137" r="4" />
      </svg>
    </div>
  );
}
