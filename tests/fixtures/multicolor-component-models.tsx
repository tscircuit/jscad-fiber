import { jscad } from "../../lib/headless"

// Original JSCAD geometry from the reported SK-22D03-G080 switch and
// RK09D1130C2P potentiometer. Only the component/GLB wrappers are omitted.
// These are appearance regression fixtures, not mechanical qualification.
const ax = 3.9

export const switchElements = (
  <>
    <jscad.colorize color="#c9ccd1">
      <jscad.cuboid size={[8.38, 6.86, 4.7]} center={[0, 0, 2.35]} />
    </jscad.colorize>
    <jscad.colorize color="#1e1e1e">
      <jscad.cuboid size={[2.03, 8.0, 2.0]} center={[-1.015, -7.43, 2.7]} />
    </jscad.colorize>
    <jscad.colorize color="#1e1e1e">
      <jscad.cuboid size={[4.4, 0.4, 2.6]} center={[0, -3.63, 2.7]} />
    </jscad.colorize>
    {[-2, 0, 2].flatMap((x) =>
      [-1.25, 1.25].map((y) => (
        <jscad.colorize key={`${x}:${y}`} color="#d8d8d8">
          <jscad.cuboid size={[0.5, 0.5, 3.4]} center={[x, y, -1.5]} />
        </jscad.colorize>
      )),
    )}
    {[-4.1, 4.1].map((x) => (
      <jscad.colorize key={x} color="#d8d8d8">
        <jscad.cuboid size={[0.3, 1.2, 3.4]} center={[x, 0, -1.5]} />
      </jscad.colorize>
    ))}
  </>
)

export const potElements = (
  <>
    <jscad.colorize color="#3b3f45">
      <jscad.cuboid size={[9.8, 11.7, 6.8]} center={[0, ax - 0.35, 3.4]} />
    </jscad.colorize>
    <jscad.colorize color="#c9ccd1">
      <jscad.cylinder radius={4.1} height={1} center={[0, ax, 7.3]} />
    </jscad.colorize>
    <jscad.colorize color="#c9ccd1">
      <jscad.cylinder radius={3.5} height={4} center={[0, ax, 9.8]} />
    </jscad.colorize>
    <jscad.colorize color="#202124">
      <jscad.subtract>
        <jscad.union>
          <jscad.cylinder radius={3} height={12.4} center={[0, ax, 18]} />
          <jscad.hull>
            <jscad.cylinder radius={3} height={0.01} center={[0, ax, 24.2]} />
            <jscad.cylinder radius={2.2} height={0.01} center={[0, ax, 25]} />
          </jscad.hull>
        </jscad.union>
        <jscad.cuboid size={[8, 4, 12.2]} center={[0, ax - 1.5 - 2, 19.1]} />
      </jscad.subtract>
    </jscad.colorize>
    {/* Terminal block on the back of the body: the three pins leave the body here. */}
    <jscad.colorize color="#2b2e33">
      <jscad.cuboid size={[7.6, 2.0, 2.6]} center={[0, -3.25, 1.3]} />
    </jscad.colorize>
    {[-2.5, 0, 2.5].map((x) => (
      <jscad.colorize key={x} color="#d8d8d8">
        <jscad.cuboid size={[0.6, 0.6, 4.6]} center={[x, -3.1, -0.7]} />
      </jscad.colorize>
    ))}
    {[-4.4, 4.4].map((x) => (
      <jscad.colorize key={x} color="#c9ccd1">
        <jscad.cuboid size={[0.4, 1.8, 4]} center={[x, ax, -1]} />
      </jscad.colorize>
    ))}
  </>
)
