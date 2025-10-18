import { useState, useRef, useEffect } from "react";

const AdminBox = ({ children }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [contentHeight, setContentHeight] = useState("auto");
    const contentRef = useRef(null);

    useEffect(() => {
        if (contentRef.current) {
            setContentHeight(isCollapsed ? 0 : contentRef.current.scrollHeight);
        }
    }, [isCollapsed, children]);

    const styles = {
        adminBox: {
            padding: "0.5em",
            backgroundColor: "#abc",
            borderRadius: "1em",
            border: "1px solid #789",
            width: "fit-content",
            marginTop: "0.5em",
            marginBottom: "0.5em",
            overflow: "hidden",
        },
        header: {
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            userSelect: "none",
        },
        content: {
            height: contentHeight,
            overflow: "hidden",
            transition: "height 0.3s ease",
        },
    };

    return (
        <div style={styles.adminBox}>
            <div
                style={styles.header}
                onClick={() => setIsCollapsed((prev) => !prev)}
                title={isCollapsed ? "Expand" : "Collapse"}
            >
                <span>Admin</span>
                <span>{isCollapsed ? "E" : "C"}</span>
            </div>
            <div ref={contentRef} style={styles.content}>
                <div style={{ paddingTop: "0.5em" }}>{children}</div>
            </div>
        </div>
    );
};

export default AdminBox;
