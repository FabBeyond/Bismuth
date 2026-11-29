import pyramid from "../assets/MainPagePyramid.svg";

export default function PyramidSchematic() {
  return (
    <div className="pyramid-schematic">
      <img src={pyramid} />
      <table className="pyramid-table">
        <tbody>
          <tr>
            <td>PROJECT</td>
            <td>BISMUTH BOT</td>
          </tr>
          <tr>
            <td>LICENSE</td>
            <td>OPEN SOURCE</td>
          </tr>
          <tr>
            <td>REVISION</td>
            <td>ALPHA - 0.10</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
