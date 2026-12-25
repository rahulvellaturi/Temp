import React from 'react';
import './Bar.css';

interface Props {
  /** How much of the space is filled, 0 to 100. */
  percent: number;
  /** Size and position of the bar. */
  className: string;
  /** Color (and movement) of the filled part. */
  fill: string;
  radius?: number;
}

/** A filled bar. The width is an SVG attribute, so no inline CSS is needed. */
const Bar: React.FC<Props> = ({ percent, className, fill, radius }) => (
  <svg className={`bar-svg ${className}`} aria-hidden="true">
    <rect width={`${percent}%`} height="100%" rx={radius} className={fill} />
  </svg>
);

export default Bar;
