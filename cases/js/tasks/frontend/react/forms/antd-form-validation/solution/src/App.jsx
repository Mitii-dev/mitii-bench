import { useState } from "react";
import { Form, Input, InputNumber, Button } from "antd";
import "antd/dist/reset.css";

if (typeof window !== "undefined") {
  if (typeof window.matchMedia !== "function") {
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
  }
  if (typeof window.ResizeObserver !== "function") {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
}

export function App() {
  const [status, setStatus] = useState("");

  const onFinish = (values) => {
    setStatus(`Saved ${values.username} (${values.age})`);
  };

  return (
    <div>
      <h1>Sign up</h1>
      <Form
        data-testid="antd-form"
        layout="vertical"
        onFinish={onFinish}
        initialValues={{ username: "", age: undefined }}
      >
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true, message: "Username is required" }]}
        >
          <Input data-testid="antd-username" placeholder="Username" />
        </Form.Item>
        <Form.Item
          name="age"
          label="Age"
          rules={[
            { required: true, message: "Age is required" },
            { type: "number", min: 18, message: "Age must be at least 18" },
            { type: "number", max: 99, message: "Age must be at most 99" },
          ]}
        >
          <InputNumber data-testid="antd-age" min={1} max={120} style={{ width: "100%" }} />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" data-testid="antd-submit">
            Submit
          </Button>
        </Form.Item>
      </Form>
      {status ? <p data-testid="antd-form-status">{status}</p> : null}
    </div>
  );
}

export default App;