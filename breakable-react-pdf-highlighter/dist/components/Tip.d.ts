import { Component } from 'react';
interface State {
    compact: boolean;
    text: string;
}
interface Props {
    onConfirm: (comment: {
        text: string;
    }) => void;
    onOpen: () => void;
    onUpdate?: () => void;
}
export declare class Tip extends Component<Props, State> {
    state: State;
    componentDidUpdate(_: Props, nextState: State): void;
    render(): import("react/jsx-runtime").JSX.Element;
}
export {};
