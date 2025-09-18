var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
import { jsx } from "react/jsx-runtime";
import { Component } from "react";
import styles from "../style/Tip.module.css.js";
class Tip extends Component {
  constructor() {
    super(...arguments);
    __publicField(this, "state", {
      compact: true,
      text: ""
    });
  }
  // for TipContainer
  componentDidUpdate(_, nextState) {
    const { onUpdate } = this.props;
    if (onUpdate && this.state.compact !== nextState.compact) {
      onUpdate();
    }
  }
  render() {
    const { onConfirm, onOpen } = this.props;
    const { compact, text } = this.state;
    return /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(
      "form",
      {
        className: styles.compact,
        onSubmit: (event) => {
          event.preventDefault();
          onConfirm({ text });
        },
        children: /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("input", { type: "submit", value: "Add Highlight" }) })
      }
    ) });
  }
}
export {
  Tip
};
