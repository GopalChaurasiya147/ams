export const getClientIP = (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0] || 
           req.connection?.remoteAddress || 
           req.socket?.remoteAddress || 
           req.ip || 
           '0.0.0.0';
};

export const extractSubnet = (ip) => {
    // Remove IPv6 prefix if present (e.g., ::ffff:192.168.1.1 -> 192.168.1.1)
    const cleanIP = ip.replace(/^::ffff:/, '');
    
    // Extract first 3 octets for IPv4 (e.g., 10.102.146.201 -> 10.102.146)
    const parts = cleanIP.split('.');
    if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.${parts[2]}`;
    }
    
    return cleanIP;
};

export const matchSubnet = (teacherSubnet, studentIP) => {
    const studentSubnet = extractSubnet(studentIP);
    return teacherSubnet === studentSubnet;
};
