import { Component } from "react";
import styles from "../style/Tip.module.css";

interface State {
  compact: boolean;
  text: string;
}

interface Props {
  onConfirm: (comment: { text: string;}) => void;
  onOpen: () => void;
  onUpdate?: () => void;
}

export class Tip extends Component<Props, State> {
  state: State = {
    compact: true,
    text: "",
  };

  // for TipContainer
  componentDidUpdate(_: Props, nextState: State) {
    const { onUpdate } = this.props;

    if (onUpdate && this.state.compact !== nextState.compact) {
      onUpdate();
    }
  }

  render() {
    const { onConfirm, onOpen } = this.props;
    const { compact, text} = this.state;

    return (
      <div>
        <form
            className={styles.compact}
            onSubmit={(event) => {
              event.preventDefault();
              onConfirm({ text});
            }}
            >
            <div>
              <input type="submit" value="Add Highlight" />
            </div>
          </form>
      </div>
    );
  }
}
